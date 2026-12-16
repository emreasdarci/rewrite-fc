import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  computeStandings,
  getKickoffSlotForMatchIndex,
  getRefereeArchetype,
  getSeasonRule,
  simulateMatch,
  type CompletedMatchResult,
  type TeamTactics,
} from '@rewrite-fc/engine';
import type { InMemoryUniverseStore } from '../store/universeStore.js';

const DEFAULT_TACTICS: TeamTactics = {
  press: 5000,
  tempo: 5000,
  width: 5000,
  defensiveLine: 5000,
  mentality: 'balanced',
};

const FastForwardBodySchema = z.object({
  forceDeadline: z.boolean().default(false),
});

export function registerCalendarRoutes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
): void {
  const phases = new Map<string, 'PRE_SEASON' | 'IN_SEASON'>();
  const readyForKickoff = new Map<string, Set<string>>();

  // POST /v1/universes/:id/fast-forward — Pre-Season -> Round 1 Kickoff
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/fast-forward',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const uid = userId.trim();
      const universe = store.getUniverse(req.params.id);
      if (!universe) return reply.code(404).send({ error: 'NOT_FOUND' });
      if (!store.isMember(universe.id, uid)) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      const body = FastForwardBodySchema.parse(req.body ?? {});
      const readySet = readyForKickoff.get(universe.id) ?? new Set<string>();
      readySet.add(uid);
      readyForKickoff.set(universe.id, readySet);

      const totalHumans = Math.max(1, universe.memberUserIds.size);
      const shouldStart =
        totalHumans === 1 ||
        readySet.size >= totalHumans ||
        body.forceDeadline;

      if (shouldStart) {
        phases.set(universe.id, 'IN_SEASON');
      }

      return reply.send({
        universeId: universe.id,
        phase: phases.get(universe.id) ?? 'PRE_SEASON',
        readyCount: readySet.size,
        totalHumans,
      });
    },
  );

  // POST /v1/universes/:id/calendar/next-match — Chronological matchday execution + live standings
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/calendar/next-match',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const universe = store.getUniverse(req.params.id);
      if (!universe) return reply.code(404).send({ error: 'NOT_FOUND' });
      if (!store.isMember(universe.id, userId.trim())) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      // Find next scheduled fixture in chronological (roundNumber, slotIndex) order
      const nextIdx = universe.fixtures.findIndex((f) => f.status === 'SCHEDULED');
      if (nextIdx === -1) {
        return reply.code(409).send({ error: 'SEASON_COMPLETED' });
      }

      const fixture = universe.fixtures[nextIdx]!;
      const sameRoundFixtures = universe.fixtures.filter(
        (f) => f.roundNumber === fixture.roundNumber,
      );
      const idxInRound = sameRoundFixtures.findIndex((f) => f.id === fixture.id);
      const kickoffSlot = getKickoffSlotForMatchIndex(Math.max(0, idxInRound));

      const homeClub = universe.clubs.find((c) => c.id === fixture.homeClubId)!;
      const awayClub = universe.clubs.find((c) => c.id === fixture.awayClubId)!;
      const rule = getSeasonRule(universe.seasonKey);

      const sim = simulateMatch({
        seed: fixture.seed,
        varEnabled: rule.varEnabled,
        referee: getRefereeArchetype('ref-05'),
        home: {
          teamId: homeClub.id,
          name: homeClub.realName,
          startingXI: homeClub.players.slice(0, 11).map((p) => ({
            id: p.id,
            name: p.realName,
            position: p.roleGroup,
            overall: p.overall,
            stamina: p.stamina,
            isForeign: p.isForeign,
          })),
          bench: [],
          tactics: DEFAULT_TACTICS,
        },
        away: {
          teamId: awayClub.id,
          name: awayClub.realName,
          startingXI: awayClub.players.slice(0, 11).map((p) => ({
            id: p.id,
            name: p.realName,
            position: p.roleGroup,
            overall: p.overall,
            stamina: p.stamina,
            isForeign: p.isForeign,
          })),
          bench: [],
          tactics: DEFAULT_TACTICS,
        },
      });

      store.saveMatchResult(
        universe.id,
        fixture.id,
        sim.homeGoals,
        sim.awayGoals,
        sim.hashChain,
        sim.events,
      );

      const completed: CompletedMatchResult[] = universe.fixtures
        .filter((f) => f.status === 'COMPLETED' && f.homeGoals !== null && f.awayGoals !== null)
        .map((f) => ({
          homeTeamId: f.homeClubId,
          awayTeamId: f.awayClubId,
          homeGoals: f.homeGoals!,
          awayGoals: f.awayGoals!,
        }));

      const liveStandings = computeStandings(
        universe.clubs.map((c) => c.id),
        completed,
        rule.tieBreakOrder,
      );

      return reply.send({
        fixtureId: fixture.id,
        roundNumber: fixture.roundNumber,
        kickoffSlot,
        homeGoals: sim.homeGoals,
        awayGoals: sim.awayGoals,
        liveStandings,
      });
    },
  );
}
