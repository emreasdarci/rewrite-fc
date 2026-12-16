import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  computeStandings,
  getRefereeArchetype,
  getSeasonRule,
  simulateMatch,
  validateSquadRules,
  type CompletedMatchResult,
  type MatchPlayerInput,
  type TeamTactics,
} from '@rewrite-fc/engine';
import type { ServerEnv } from '../config.js';
import type { AuthAuditStore } from '../services/authService.js';
import type { SeededClub, SeededPlayer } from '../seeder/seasonSeeder.js';
import {
  ClubAlreadyTakenError,
  type InMemoryUniverseStore,
  type StoredUniverse,
} from '../store/universeStore.js';

const ScheduleConfigSchema = z
  .object({
    intervalHours: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional(),
    dailyHourLocal: z.number().int().min(0).max(23).optional(),
    timezoneOffsetMinutes: z.number().int().min(-720).max(840).optional(),
  })
  .optional();

const CreateUniverseBodySchema = z.object({
  name: z.string().min(1).max(80),
  seasonKey: z.string().regex(/^[0-9]{4}-[0-9]{2}$/),
  clubSourceKey: z.string().min(1).optional(),
  scheduleMode: z
    .enum(['INSTANT_READY', 'HOURLY', 'DAILY', 'WEEKLY_REALISTIC'])
    .default('INSTANT_READY'),
  scheduleConfig: ScheduleConfigSchema,
  seed: z.number().int().positive().default(202324),
});

const TacticsSchema = z.object({
  press: z.number().int().min(0).max(10000).default(5000),
  tempo: z.number().int().min(0).max(10000).default(5000),
  width: z.number().int().min(0).max(10000).default(5000),
  defensiveLine: z.number().int().min(0).max(10000).default(5000),
  mentality: z
    .enum(['ultra_defensive', 'defensive', 'balanced', 'attacking', 'all_out'])
    .default('balanced'),
});

const PutLineupBodySchema = z.object({
  clubId: z.string().min(1),
  startingPlayerIds: z.array(z.string().min(1)).length(11),
  benchPlayerIds: z.array(z.string().min(1)).max(12).default([]),
  tactics: TacticsSchema.default({}),
  transferWindow: z.enum(['summer', 'winter']).default('summer'),
});

const DEFAULT_TACTICS: TeamTactics = {
  press: 5000,
  tempo: 5000,
  width: 5000,
  defensiveLine: 5000,
  mentality: 'balanced',
};

function displayClubName(
  club: SeededClub,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
): string {
  return mode === 'alias' ? club.aliasName : club.realName;
}

function displayPlayerName(
  player: SeededPlayer,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
): string {
  return mode === 'alias' ? player.aliasName : player.realName;
}

/** Public player DTO — explicitly omits hidden `potential`. */
function toPublicPlayer(
  player: SeededPlayer,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
) {
  return {
    id: player.id,
    sourceKey: player.sourceKey,
    displayName: displayPlayerName(player, mode),
    position: player.position,
    isForeign: player.isForeign,
    overall: player.overall,
    stamina: player.stamina,
    weeklyWageMinor: player.weeklyWageMinor.toString(),
  };
}

function toPublicClub(
  club: SeededClub,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
) {
  return {
    id: club.id,
    sourceKey: club.sourceKey,
    displayName: displayClubName(club, mode),
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    badgePattern: club.badgePattern,
    reputation: club.reputation,
    budgetMinor: club.budgetMinor.toString(),
    wageLimitMinor: club.wageLimitMinor.toString(),
    managerUserId: club.managerUserId,
    ownerUserId: club.managerUserId,
    isReserved: false,
    squadCount: club.players.length,
  };
}

function getRequestUserId(req: FastifyRequest): string | null {
  const header = req.headers['x-user-id'];
  if (typeof header === 'string' && header.trim().length > 0) {
    return header.trim();
  }
  return null;
}

function requireUniverseMember(
  req: FastifyRequest,
  reply: FastifyReply,
  store: InMemoryUniverseStore,
  universeId: string,
): StoredUniverse | null {
  const userId = getRequestUserId(req);
  if (!userId) {
    void reply.code(401).send({ error: 'UNAUTHORIZED', message: 'x-user-id header is required' });
    return null;
  }
  const universe = store.getUniverse(universeId);
  if (!universe) {
    void reply.code(404).send({ error: 'NOT_FOUND', message: 'Universe not found' });
    return null;
  }
  if (!store.isMember(universeId, userId)) {
    void reply.code(403).send({ error: 'FORBIDDEN', message: 'User is not a member of this universe' });
    return null;
  }
  return universe;
}

function toMatchPlayerInput(
  player: SeededPlayer,
  mode: ServerEnv['DISPLAY_NAME_MODE'],
): MatchPlayerInput {
  return {
    id: player.id,
    name: displayPlayerName(player, mode),
    position: player.roleGroup,
    overall: player.overall,
    stamina: player.stamina,
    isForeign: player.isForeign,
  };
}

export function registerUniverseRoutes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
  env: ServerEnv,
  authStore?: AuthAuditStore,
): void {
  const mode = env.DISPLAY_NAME_MODE;

  // POST /v1/universes
  app.post('/v1/universes', async (req, reply) => {
    const userId = getRequestUserId(req);
    if (!userId) {
      return reply.code(401).send({ error: 'UNAUTHORIZED', message: 'x-user-id header is required' });
    }

    const parsed = CreateUniverseBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    try {
      const universe = store.createUniverse({
        name: parsed.data.name,
        seasonKey: parsed.data.seasonKey,
        clubSourceKey: parsed.data.clubSourceKey,
        ownerUserId: userId,
        scheduleMode: parsed.data.scheduleMode,
        scheduleConfig: parsed.data.scheduleConfig,
        seed: parsed.data.seed,
      });

      const myClub = universe.clubs.find((c) => c.managerUserId === userId) ?? null;
      authStore?.setActiveCareer(userId, universe.id, myClub?.id ?? null);

      return reply.code(201).send({
        id: universe.id,
        name: universe.name,
        seasonKey: universe.seasonKey,
        inviteCode: universe.inviteCode,
        status: universe.status,
        scheduleMode: universe.scheduleMode,
        scheduleConfig: universe.scheduleConfig,
        currentRound: universe.currentRound,
        displayNameMode: mode,
        clubCount: universe.clubs.length,
        fixtureCount: universe.fixtures.length,
        clubs: universe.clubs.map((c) => toPublicClub(c, mode)),
        selectedClub: myClub
          ? {
              ...toPublicClub(myClub, mode),
              players: myClub.players.map((p) => toPublicPlayer(p, mode)),
            }
          : null,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create universe';
      return reply.code(400).send({ error: 'BAD_REQUEST', message });
    }
  });

  // POST /v1/universes/join — join a group league via 6-char invite code
  app.post('/v1/universes/join', async (req, reply) => {
    const userId = getRequestUserId(req);
    if (!userId) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const body = z
      .object({
        inviteCode: z.string().length(6),
        username: z.string().min(2).max(32).default('Menajer'),
      })
      .safeParse(req.body);
    if (!body.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: body.error.issues });
    }

    const universe = store.getUniverseByInviteCode(body.data.inviteCode);
    if (!universe) {
      return reply.code(404).send({ error: 'INVALID_INVITE_CODE', message: 'Davet kodu bulunamadı.' });
    }

    store.joinUniverse(universe.id, userId, body.data.username);
    return reply.send({
      joined: true,
      universeId: universe.id,
      seasonKey: universe.seasonKey,
      inviteCode: universe.inviteCode,
      clubs: universe.clubs.map((c) => toPublicClub(c, mode)),
      members: Array.from(universe.members.values()),
    });
  });

  // POST /v1/universes/:id/clubs/:clubId/claim — strict unique club claim (409 on conflict)
  app.post<{ Params: { id: string; clubId: string } }>(
    '/v1/universes/:id/clubs/:clubId/claim',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;
      const userId = getRequestUserId(req)!;

      try {
        const club = await store.claimClubAtomic(universe.id, userId, req.params.clubId);
        authStore?.setActiveCareer(userId, universe.id, club.id);
        return reply.send({
          claimed: true,
          club: toPublicClub(club, mode),
        });
      } catch (err: unknown) {
        if (err instanceof ClubAlreadyTakenError) {
          return reply.code(409).send({
            error: 'CLUB_ALREADY_TAKEN',
            message: err.message,
          });
        }
        return reply.code(404).send({ error: 'CLUB_NOT_FOUND' });
      }
    },
  );

  // POST /v1/universes/:id/start — creator starts season, unclaimed clubs -> AI
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/start',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;
      const userId = getRequestUserId(req)!;
      if (universe.ownerUserId !== userId) {
        return reply.code(403).send({
          error: 'ONLY_OWNER_CAN_START',
          message: 'Sezonu yalnızca grup kurucusu başlatabilir.',
        });
      }

      universe.status = 'ACTIVE';
      const aiClubCount = universe.clubs.filter((c) => c.managerUserId === null).length;
      return reply.send({
        started: true,
        status: universe.status,
        humanClubCount: universe.clubs.length - aiClubCount,
        aiClubCount,
      });
    },
  );

  // GET /v1/universes/:id — full universe state with persisted managedClub (zero clubs[0] fallback)
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;
      const userId = getRequestUserId(req)!;
      const managedClub =
        universe.clubs.find((c) => c.managerUserId === userId) ?? null;

      return reply.send({
        id: universe.id,
        name: universe.name,
        seasonKey: universe.seasonKey,
        inviteCode: universe.inviteCode,
        status: universe.status,
        scheduleMode: universe.scheduleMode,
        scheduleConfig: universe.scheduleConfig,
        currentRound: universe.currentRound,
        managedClub: managedClub
          ? {
              ...toPublicClub(managedClub, mode),
              players: managedClub.players.map((p) => toPublicPlayer(p, mode)),
            }
          : null,
        clubs: universe.clubs.map((c) => toPublicClub(c, mode)),
      });
    },
  );

  // GET /v1/universes/:id/standings
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id/standings',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;

      const rule = getSeasonRule(universe.seasonKey);
      const completed: CompletedMatchResult[] = universe.fixtures
        .filter((f) => f.status === 'COMPLETED' && f.homeGoals !== null && f.awayGoals !== null)
        .map((f) => ({
          homeTeamId: f.homeClubId,
          awayTeamId: f.awayClubId,
          homeGoals: f.homeGoals!,
          awayGoals: f.awayGoals!,
        }));

      const clubMap = new Map(universe.clubs.map((c) => [c.id, c]));
      const rows = computeStandings(
        universe.clubs.map((c) => c.id),
        completed,
        rule.tieBreakOrder,
      ).map((row) => {
        const club = clubMap.get(row.teamId)!;
        return {
          ...row,
          clubName: displayClubName(club, mode),
          primaryColor: club.primaryColor,
          secondaryColor: club.secondaryColor,
          badgePattern: club.badgePattern,
        };
      });

      return reply.send({
        universeId: universe.id,
        seasonKey: universe.seasonKey,
        tieBreakOrder: rule.tieBreakOrder,
        standings: rows,
      });
    },
  );

  // GET /v1/universes/:id/fixtures
  app.get<{ Params: { id: string }; Querystring: { round?: string } }>(
    '/v1/universes/:id/fixtures',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;

      const roundFilter = req.query.round ? Number(req.query.round) : undefined;
      const clubMap = new Map(universe.clubs.map((c) => [c.id, c]));

      const fixtures = universe.fixtures
        .filter((f) => (roundFilter !== undefined ? f.roundNumber === roundFilter : true))
        .map((f) => {
          const home = clubMap.get(f.homeClubId)!;
          const away = clubMap.get(f.awayClubId)!;
          return {
            id: f.id,
            roundNumber: f.roundNumber,
            status: f.status,
            homeClubId: f.homeClubId,
            homeClubName: displayClubName(home, mode),
            awayClubId: f.awayClubId,
            awayClubName: displayClubName(away, mode),
            homeGoals: f.homeGoals,
            awayGoals: f.awayGoals,
            kickoffAt: f.kickoffAt,
            slotLabelTr: f.slotLabelTr,
            hashChain: f.hashChain,
          };
        });

      return reply.send({
        universeId: universe.id,
        seasonKey: universe.seasonKey,
        fixtures,
      });
    },
  );

  // PUT /v1/universes/:id/fixtures/:fid/lineup
  app.put<{ Params: { id: string; fid: string } }>(
    '/v1/universes/:id/fixtures/:fid/lineup',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;

      const fixture = universe.fixtures.find((f) => f.id === req.params.fid);
      if (!fixture) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Fixture not found' });
      }

      const parsed = PutLineupBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
      }

      const { clubId, startingPlayerIds, benchPlayerIds, tactics, transferWindow } =
        parsed.data;
      if (clubId !== fixture.homeClubId && clubId !== fixture.awayClubId) {
        return reply.code(400).send({
          error: 'INVALID_CLUB',
          message: 'Club is not a participant in this fixture',
        });
      }

      const squad = store.getClubPlayers(universe, clubId);
      const squadById = new Map(squad.map((p) => [p.id, p]));

      const onPitchPlayers = startingPlayerIds
        .map((pid) => squadById.get(pid))
        .filter((p): p is SeededPlayer => p !== undefined);
      const benchPlayers = benchPlayerIds
        .map((pid) => squadById.get(pid))
        .filter((p): p is SeededPlayer => p !== undefined);

      if (onPitchPlayers.length !== 11 || benchPlayers.length !== benchPlayerIds.length) {
        return reply.code(400).send({
          error: 'INVALID_PLAYERS',
          message: 'All selected players must belong to the club squad',
        });
      }

      const rule = getSeasonRule(universe.seasonKey);
      const validation = validateSquadRules({
        rule,
        contractedPlayers: squad,
        matchSquadPlayers: [...onPitchPlayers, ...benchPlayers],
        onPitchPlayers,
        transferWindow,
      });

      if (!validation.valid) {
        return reply.code(422).send({
          error: 'SQUAD_RULE_VIOLATION',
          violations: validation.violations,
        });
      }

      store.saveLineup(universe.id, {
        fixtureId: fixture.id,
        clubId,
        startingPlayerIds,
        benchPlayerIds,
        tactics,
      });

      return reply.send({
        saved: true,
        fixtureId: fixture.id,
        clubId,
        ruleValidation: validation,
      });
    },
  );

  // POST /v1/universes/:id/fixtures/:fid/simulate
  app.post<{ Params: { id: string; fid: string } }>(
    '/v1/universes/:id/fixtures/:fid/simulate',
    async (req, reply) => {
      const universe = requireUniverseMember(req, reply, store, req.params.id);
      if (!universe) return;

      const fixture = universe.fixtures.find((f) => f.id === req.params.fid);
      if (!fixture) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Fixture not found' });
      }

      const homeClub = universe.clubs.find((c) => c.id === fixture.homeClubId)!;
      const awayClub = universe.clubs.find((c) => c.id === fixture.awayClubId)!;
      const rule = getSeasonRule(universe.seasonKey);
      const ref = getRefereeArchetype('ref-05');

      const buildLineupTeam = (club: SeededClub) => {
        const saved = store.getLineup(universe.id, fixture.id, club.id);
        const byId = new Map(club.players.map((p) => [p.id, p]));
        const starting = saved
          ? saved.startingPlayerIds
              .map((pid) => byId.get(pid))
              .filter((p): p is SeededPlayer => p !== undefined)
          : club.players.slice(0, 11);
        const bench = saved
          ? saved.benchPlayerIds
              .map((pid) => byId.get(pid))
              .filter((p): p is SeededPlayer => p !== undefined)
          : club.players.slice(11, 18);

        return {
          teamId: club.id,
          name: displayClubName(club, mode),
          startingXI: starting.map((p) => toMatchPlayerInput(p, mode)),
          bench: bench.map((p) => toMatchPlayerInput(p, mode)),
          tactics: saved?.tactics ?? DEFAULT_TACTICS,
        };
      };

      const sim = simulateMatch({
        seed: fixture.seed,
        varEnabled: rule.varEnabled,
        referee: ref,
        home: buildLineupTeam(homeClub),
        away: buildLineupTeam(awayClub),
      });

      store.saveMatchResult(
        universe.id,
        fixture.id,
        sim.homeGoals,
        sim.awayGoals,
        sim.hashChain,
        sim.events,
      );

      return reply.send({
        fixtureId: fixture.id,
        homeClubName: displayClubName(homeClub, mode),
        awayClubName: displayClubName(awayClub, mode),
        homeGoals: sim.homeGoals,
        awayGoals: sim.awayGoals,
        hashChain: sim.hashChain,
        stats: sim.stats,
        eventCount: sim.events.length,
      });
    },
  );
}
