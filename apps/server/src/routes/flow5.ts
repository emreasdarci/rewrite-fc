import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  buildCoachPoachingLedgerEntries,
  buildCoachSeveranceLedgerEntries,
  buildCoachSigningLedgerEntries,
  resolveInternationalDutyReturn,
  runPreMatchTeamTraining,
  selectInternationalCallUps,
  sortLockUuids,
  type CoachProfile,
} from '@rewrite-fc/engine';
import type { ServerEnv } from '../config.js';
import type { InMemoryUniverseStore, StoredUniverse } from '../store/universeStore.js';

const FireCoachSchema = z.object({
  clubId: z.string().min(1),
});

const HireCoachSchema = z.object({
  clubId: z.string().min(1),
});

const PreMatchTrainingBodySchema = z.object({
  clubId: z.string().min(1),
  focus: z.enum([
    'TAKTIK_PROVA',
    'YUKSEK_TEMPO_KONDISYON',
    'DURAN_TOP_ORGANIZASYONU',
    'HAFIF_TER_IDMANI',
    'ANTRENMANSIZ',
  ]),
});

function requireMember(
  req: FastifyRequest,
  reply: FastifyReply,
  store: InMemoryUniverseStore,
  universeId: string,
): StoredUniverse | null {
  const userId = req.headers['x-user-id'];
  if (typeof userId !== 'string' || userId.trim().length === 0) {
    void reply.code(401).send({ error: 'UNAUTHORIZED' });
    return null;
  }
  const universe = store.getUniverse(universeId);
  if (!universe) {
    void reply.code(404).send({ error: 'NOT_FOUND' });
    return null;
  }
  if (!store.isMember(universe.id, userId.trim())) {
    void reply.code(403).send({ error: 'FORBIDDEN' });
    return null;
  }
  return universe;
}

function toPublicCoach(
  coach: CoachProfile,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
) {
  return {
    id: coach.id,
    displayName: mode === 'alias' ? coach.aliasName : coach.realName,
    clubId: coach.clubId,
    preferredFormation: coach.preferredFormation,
    tacticalStyle: coach.tacticalStyle,
    rating: coach.rating,
    weeklyWageMinor: coach.weeklyWageMinor.toString(),
    buyoutFeeMinor: coach.buyoutFeeMinor.toString(),
    severanceFeeMinor: coach.severanceFeeMinor.toString(),
  };
}

export function registerFlow5Routes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
  env: ServerEnv,
): void {
  const mode = env.DISPLAY_NAME_MODE;

  // GET /v1/universes/:id/coaches — list club coaches & free agents
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id/coaches',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      return reply.send({
        universeId: universe.id,
        coaches: universe.coaches.map((c) => toPublicCoach(c, mode)),
      });
    },
  );

  // POST /v1/universes/:id/coaches/fire — dismiss current coach with balanced severance ledger
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/coaches/fire',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const parsed = FireCoachSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const club = universe.clubs.find((c) => c.id === parsed.data.clubId);
      if (!club) return reply.code(404).send({ error: 'CLUB_NOT_FOUND' });

      const currentCoach = universe.coaches.find((c) => c.clubId === club.id);
      if (!currentCoach) {
        return reply.code(409).send({ error: 'NO_ACTIVE_COACH' });
      }

      if (club.budgetMinor < currentCoach.severanceFeeMinor) {
        return reply.code(422).send({ error: 'INSUFFICIENT_BUDGET_FOR_SEVERANCE' });
      }

      const ledgerEntries = buildCoachSeveranceLedgerEntries(
        club.id,
        currentCoach.severanceFeeMinor,
      );
      club.budgetMinor -= currentCoach.severanceFeeMinor;
      currentCoach.clubId = null;

      return reply.send({
        fired: true,
        coach: toPublicCoach(currentCoach, mode),
        severancePaidMinor: currentCoach.severanceFeeMinor.toString(),
        remainingBudgetMinor: club.budgetMinor.toString(),
        ledgerEntries: ledgerEntries.map((e) => ({
          accountCode: e.accountCode,
          amountMinor: e.amountMinor.toString(),
        })),
      });
    },
  );

  // POST /v1/universes/:id/coaches/:coachId/hire — hire free agent OR poach rival club coach
  app.post<{ Params: { id: string; coachId: string } }>(
    '/v1/universes/:id/coaches/:coachId/hire',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const parsed = HireCoachSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const buyerClub = universe.clubs.find((c) => c.id === parsed.data.clubId);
      if (!buyerClub) return reply.code(404).send({ error: 'CLUB_NOT_FOUND' });

      const targetCoach = universe.coaches.find((c) => c.id === req.params.coachId);
      if (!targetCoach) return reply.code(404).send({ error: 'COACH_NOT_FOUND' });

      if (targetCoach.clubId === buyerClub.id) {
        return reply.code(409).send({ error: 'ALREADY_CLUB_COACH' });
      }

      // Club must dismiss existing coach before hiring a new one
      const existingCoach = universe.coaches.find((c) => c.clubId === buyerClub.id);
      if (existingCoach) {
        return reply.code(409).send({
          error: 'DISMISS_CURRENT_COACH_FIRST',
          message: 'Yeni teknik direktör almadan önce mevcut teknik direktörü göndermelisiniz.',
        });
      }

      const fee = targetCoach.buyoutFeeMinor;
      if (buyerClub.budgetMinor < fee) {
        return reply.code(422).send({ error: 'INSUFFICIENT_BUDGET' });
      }

      const sellerClub = targetCoach.clubId
        ? universe.clubs.find((c) => c.id === targetCoach.clubId)
        : undefined;

      let ledgerEntries;
      if (sellerClub) {
        // Poaching from rival club: canonical sorted UUID lock order + balanced ledger
        const _lockedOrder = sortLockUuids([buyerClub.id, sellerClub.id]);
        void _lockedOrder;
        ledgerEntries = buildCoachPoachingLedgerEntries(
          buyerClub.id,
          sellerClub.id,
          fee,
        );
        buyerClub.budgetMinor -= fee;
        sellerClub.budgetMinor += fee;
      } else {
        // Free agent signing
        ledgerEntries = buildCoachSigningLedgerEntries(buyerClub.id, fee);
        buyerClub.budgetMinor -= fee;
      }

      targetCoach.clubId = buyerClub.id;

      return reply.send({
        hired: true,
        poachedFromClubId: sellerClub?.id ?? null,
        coach: toPublicCoach(targetCoach, mode),
        feePaidMinor: fee.toString(),
        buyerBudgetMinor: buyerClub.budgetMinor.toString(),
        sellerBudgetMinor: sellerClub?.budgetMinor.toString() ?? null,
        ledgerEntries: ledgerEntries.map((e) => ({
          accountCode: e.accountCode,
          amountMinor: e.amountMinor.toString(),
        })),
      });
    },
  );

  // GET /v1/universes/:id/calendar — view master chronological season calendar
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id/calendar',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const currentEvent =
        universe.masterCalendar.events[universe.calendarCursor] ?? null;

      return reply.send({
        universeId: universe.id,
        seasonKey: universe.seasonKey,
        cursor: universe.calendarCursor,
        totalEvents: universe.masterCalendar.events.length,
        currentEvent,
        activeInternationalBreak: universe.activeInternationalBreak,
      });
    },
  );

  // POST /v1/universes/:id/calendar/advance — strict chronological progression + international breaks
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/calendar/advance',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const prevEvent = universe.masterCalendar.events[universe.calendarCursor];

      // If leaving an INTERNATIONAL_BREAK, return players with realistic fatigue & minor knock chance
      if (prevEvent?.type === 'INTERNATIONAL_BREAK') {
        for (const club of universe.clubs) {
          for (const p of club.players) {
            if (p.onInternationalDuty) {
              const ret = resolveInternationalDutyReturn(
                p.id,
                universe.seed + universe.calendarCursor * 13 + p.overall,
              );
              p.onInternationalDuty = false;
              p.fatigue = Math.min(10_000, p.fatigue + ret.fatigueAdded);
              if (ret.minorKnockDays > 0) {
                p.injuredDays = Math.max(p.injuredDays, ret.minorKnockDays);
              }
            }
          }
        }
        universe.activeInternationalBreak = null;
      }

      if (universe.calendarCursor + 1 >= universe.masterCalendar.events.length) {
        return reply.code(409).send({ error: 'CALENDAR_ENDED' });
      }

      universe.calendarCursor += 1;
      const nextEvent = universe.masterCalendar.events[universe.calendarCursor]!;

      if (nextEvent.type === 'INTERNATIONAL_BREAK') {
        const candidates = universe.clubs.flatMap((c) =>
          c.players.map((p) => ({
            id: p.id,
            clubId: c.id,
            displayName: mode === 'alias' ? p.aliasName : p.realName,
            position: p.position,
            overall: p.overall,
            isForeign: p.isForeign,
            injuredDays: p.injuredDays,
          })),
        );

        const report = selectInternationalCallUps(
          candidates,
          nextEvent.breakNumber ?? 1,
          nextEvent.dayOffset,
          universe.seed,
        );

        const calledIds = new Set(report.calledUp.map((e) => e.playerId));
        for (const club of universe.clubs) {
          for (const p of club.players) {
            p.onInternationalDuty = calledIds.has(p.id);
          }
        }
        universe.activeInternationalBreak = report;
      }

      return reply.send({
        universeId: universe.id,
        cursor: universe.calendarCursor,
        currentEvent: nextEvent,
        activeInternationalBreak: universe.activeInternationalBreak,
      });
    },
  );

  // POST /v1/universes/:id/fixtures/:fid/pre-match-training — optional once-per-fixture training
  app.post<{ Params: { id: string; fid: string } }>(
    '/v1/universes/:id/fixtures/:fid/pre-match-training',
    async (req, reply) => {
      const universe = requireMember(req, reply, store, req.params.id);
      if (!universe) return;

      const fixture = universe.fixtures.find((f) => f.id === req.params.fid);
      if (!fixture) return reply.code(404).send({ error: 'FIXTURE_NOT_FOUND' });

      const parsed = PreMatchTrainingBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const club = universe.clubs.find((c) => c.id === parsed.data.clubId);
      if (!club) return reply.code(404).send({ error: 'CLUB_NOT_FOUND' });

      const trainKey = `${fixture.id}:${club.id}`;
      const alreadyTrained = universe.preMatchTrainedFixtures.has(trainKey);
      const activeCoach = universe.coaches.find((c) => c.clubId === club.id) ?? null;

      const result = runPreMatchTeamTraining({
        fixtureId: fixture.id,
        alreadyTrained,
        focus: parsed.data.focus,
        coach: activeCoach,
        seed: fixture.seed + 91,
        players: club.players.map((p) => ({
          id: p.id,
          fatigue: p.fatigue,
          form: p.form,
          injuryProne: 2500,
          injuredDays: p.injuredDays,
          onInternationalDuty: p.onInternationalDuty,
        })),
      });

      if (alreadyTrained) {
        return reply.code(409).send({
          error: 'PRE_MATCH_ALREADY_TRAINED',
          result,
        });
      }

      // Mark trained (even if skipped via ANTRENMANSIZ so state is locked per fixture)
      universe.preMatchTrainedFixtures.add(trainKey);

      const outcomeById = new Map(result.outcomes.map((o) => [o.playerId, o]));
      for (const p of club.players) {
        const out = outcomeById.get(p.id);
        if (out && out.participated) {
          p.fatigue = out.nextFatigue;
          p.form = out.nextForm;
          if (out.newInjuryDays > 0) {
            p.injuredDays = Math.max(p.injuredDays, out.newInjuryDays);
          }
        }
      }

      return reply.send({
        universeId: universe.id,
        fixtureId: fixture.id,
        preMatchTrained: true,
        result,
      });
    },
  );
}
