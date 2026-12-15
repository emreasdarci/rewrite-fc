import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ExpoPushService } from '../services/pushService.js';

interface PrivateLeague {
  id: string;
  name: string;
  seasonKey: string;
  inviteCode: string;
  ownerUserId: string;
  nextMatchdayUtc: string;
  members: Map<string, { clubSourceKey: string; ready: boolean; aiControlled: boolean }>;
  currentRound: number;
}

const CreateLeagueSchema = z.object({
  name: z.string().min(1).max(80),
  seasonKey: z.string().regex(/^[0-9]{4}-[0-9]{2}$/),
  clubSourceKey: z.string().min(1),
  /** Daily scheduled matchday time in UTC ISO format */
  nextMatchdayUtc: z.string().datetime(),
});

const JoinLeagueSchema = z.object({
  inviteCode: z.string().min(4),
  clubSourceKey: z.string().min(1),
});

const RegisterPushSchema = z.object({
  expoPushToken: z.string().min(10),
});

export function registerMultiplayerRoutes(
  app: FastifyInstance,
  pushService: ExpoPushService,
): void {
  const leagues = new Map<string, PrivateLeague>();
  const inviteToLeagueId = new Map<string, string>();
  let leagueCounter = 0;

  // POST /v1/leagues — create private league with invite code
  app.post('/v1/leagues', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const parsed = CreateLeagueSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    leagueCounter += 1;
    const id = `80000000-0000-4000-8000-${leagueCounter.toString(16).padStart(12, '0')}`;
    const inviteCode = `RFC-${String(1000 + leagueCounter)}`;

    const members = new Map<
      string,
      { clubSourceKey: string; ready: boolean; aiControlled: boolean }
    >();
    members.set(userId.trim(), {
      clubSourceKey: parsed.data.clubSourceKey,
      ready: false,
      aiControlled: false,
    });

    const league: PrivateLeague = {
      id,
      name: parsed.data.name,
      seasonKey: parsed.data.seasonKey,
      inviteCode,
      ownerUserId: userId.trim(),
      nextMatchdayUtc: parsed.data.nextMatchdayUtc,
      members,
      currentRound: 1,
    };

    leagues.set(id, league);
    inviteToLeagueId.set(inviteCode, id);

    return reply.code(201).send({
      id: league.id,
      name: league.name,
      seasonKey: league.seasonKey,
      inviteCode: league.inviteCode,
      nextMatchdayUtc: league.nextMatchdayUtc,
      memberCount: league.members.size,
    });
  });

  // POST /v1/leagues/join — join private league by invite code
  app.post('/v1/leagues/join', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const parsed = JoinLeagueSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    const leagueId = inviteToLeagueId.get(parsed.data.inviteCode);
    const league = leagueId ? leagues.get(leagueId) : undefined;
    if (!league) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'Invalid invite code' });
    }

    const clubTaken = Array.from(league.members.values()).some(
      (m) => m.clubSourceKey === parsed.data.clubSourceKey,
    );
    if (clubTaken) {
      return reply.code(409).send({ error: 'CLUB_TAKEN', message: 'Club is already claimed' });
    }

    league.members.set(userId.trim(), {
      clubSourceKey: parsed.data.clubSourceKey,
      ready: false,
      aiControlled: false,
    });

    return reply.send({
      joined: true,
      leagueId: league.id,
      memberCount: league.members.size,
    });
  });

  // POST /v1/leagues/:id/ready — Ready-Up lock
  app.post<{ Params: { id: string } }>(
    '/v1/leagues/:id/ready',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const league = leagues.get(req.params.id);
      if (!league) {
        return reply.code(404).send({ error: 'NOT_FOUND' });
      }
      const member = league.members.get(userId.trim());
      if (!member) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      member.ready = true;
      member.aiControlled = false;

      const allReady = Array.from(league.members.values()).every((m) => m.ready);
      return reply.send({
        leagueId: league.id,
        ready: true,
        allReady,
      });
    },
  );

  // POST /v1/leagues/:id/advance — AI takes over unready/inactive clubs at deadline
  app.post<{ Params: { id: string } }>(
    '/v1/leagues/:id/advance',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const league = leagues.get(req.params.id);
      if (!league) {
        return reply.code(404).send({ error: 'NOT_FOUND' });
      }
      if (!league.members.has(userId.trim())) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      const aiTakenOverClubs: string[] = [];
      for (const member of league.members.values()) {
        if (!member.ready) {
          member.aiControlled = true;
          aiTakenOverClubs.push(member.clubSourceKey);
        }
        member.ready = false;
      }

      league.currentRound += 1;
      return reply.send({
        leagueId: league.id,
        advancedToRound: league.currentRound,
        aiTakenOverClubs,
      });
    },
  );

  // POST /v1/push/register — Expo Push Token registration
  app.post('/v1/push/register', async (req, reply) => {
    const userId = req.headers['x-user-id'];
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    const parsed = RegisterPushSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    }

    pushService.registerToken(userId.trim(), parsed.data.expoPushToken);
    return reply.code(201).send({ registered: true });
  });
}
