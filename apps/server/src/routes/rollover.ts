import type { FastifyInstance } from 'fastify';
import {
  computeStandings,
  generateMidweekEuropeanFixtures,
  getSeasonRule,
  runSeasonRollover,
  type CompletedMatchResult,
} from '@rewrite-fc/engine';
import type { InMemoryUniverseStore } from '../store/universeStore.js';

export function registerRolloverRoutes(
  app: FastifyInstance,
  store: InMemoryUniverseStore,
): void {
  // GET /v1/universes/:id/european-fixtures
  app.get<{ Params: { id: string } }>(
    '/v1/universes/:id/european-fixtures',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const universe = store.getUniverse(req.params.id);
      if (!universe) {
        return reply.code(404).send({ error: 'NOT_FOUND' });
      }
      if (!store.isMember(universe.id, userId.trim())) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      // Top 3 clubs by reputation qualify for continental cups in pilot
      const qualifiedClubIds = [...universe.clubs]
        .sort((a, b) => b.reputation - a.reputation)
        .slice(0, 3)
        .map((c) => c.id);

      const calendar = generateMidweekEuropeanFixtures(
        qualifiedClubIds,
        universe.seasonKey,
        universe.seed + 500,
      );

      return reply.send({
        universeId: universe.id,
        ...calendar,
      });
    },
  );

  // POST /v1/universes/:id/rollover
  app.post<{ Params: { id: string } }>(
    '/v1/universes/:id/rollover',
    async (req, reply) => {
      const userId = req.headers['x-user-id'];
      if (typeof userId !== 'string' || userId.trim().length === 0) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
      }
      const universe = store.getUniverse(req.params.id);
      if (!universe) {
        return reply.code(404).send({ error: 'NOT_FOUND' });
      }
      if (!store.isMember(universe.id, userId.trim())) {
        return reply.code(403).send({ error: 'FORBIDDEN' });
      }

      const rule = getSeasonRule(universe.seasonKey);
      const completed: CompletedMatchResult[] = universe.fixtures
        .filter((f) => f.status === 'COMPLETED' && f.homeGoals !== null && f.awayGoals !== null)
        .map((f) => ({
          homeTeamId: f.homeClubId,
          awayTeamId: f.awayClubId,
          homeGoals: f.homeGoals!,
          awayGoals: f.awayGoals!,
        }));

      const finalStandings = computeStandings(
        universe.clubs.map((c) => c.id),
        completed,
        rule.tieBreakOrder,
      );

      const rollover = runSeasonRollover({
        seasonKey: universe.seasonKey,
        currentSeasonIndex: 1,
        finalStandings,
        players: universe.clubs.flatMap((c) =>
          c.players.map((p) => ({
            id: p.id,
            clubId: c.id,
            age: 24,
            overall: p.overall,
            potential: p.potential,
            contractExpiresSeason: 2,
          })),
        ),
        promotedClubIds: Array.from(
          { length: rule.relegationCount },
          (_, i) => `promoted-club-${i + 1}`,
        ),
        seed: universe.seed + 1000,
      });

      return reply.send({
        universeId: universe.id,
        championClubId: rollover.championClubId,
        hasSuperFinal: rollover.superFinal !== null,
        relegatedCount: rollover.relegatedClubIds.length,
        promotedCount: rollover.promotedClubIds.length,
        expiredContractsCount: rollover.expiredContractPlayerIds.length,
        nextSeasonRounds: rollover.nextSeasonFixtures.totalRounds,
      });
    },
  );
}
