import Fastify, { type FastifyInstance } from 'fastify';
import { ALL_SEASONS_RULES } from '@rewrite-fc/engine';
import { loadServerEnv, type ServerEnv } from './config.js';
import { registerClubOpsRoutes } from './routes/transfers.js';
import { registerUniverseRoutes } from './routes/universes.js';
import { InMemoryUniverseStore } from './store/universeStore.js';

export function buildServer(
  env: ServerEnv = loadServerEnv(),
  store: InMemoryUniverseStore = new InMemoryUniverseStore(),
): FastifyInstance {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  app.get('/health', async () => ({
    status: 'ok',
    service: '@rewrite-fc/server',
    displayNameMode: env.DISPLAY_NAME_MODE,
    seasonsLoaded: ALL_SEASONS_RULES.seasons.length,
    redisConfigured: Boolean(env.REDIS_URL),
    databaseConfigured: Boolean(env.DATABASE_URL),
  }));

  app.get('/v1/seasons', async () => ({
    schemaVersion: ALL_SEASONS_RULES.schemaVersion,
    seasons: ALL_SEASONS_RULES.seasons.map((s) => ({
      seasonKey: s.seasonKey,
      title: s.title,
      teamCount: s.teamCount,
      regularRounds: s.regularRounds,
      hasByeWeek: s.hasByeWeek,
      hasSuperFinal: s.hasSuperFinal,
      varEnabled: s.varEnabled,
      foreignRuleLabel: s.foreignRule.label,
    })),
  }));

  registerUniverseRoutes(app, store, env);
  registerClubOpsRoutes(app, store);

  return app;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isDirectRun) {
  const env = loadServerEnv();
  const app = buildServer(env);
  app
    .listen({ port: env.PORT, host: env.HOST })
    .catch((err: unknown) => {
      app.log.error(err);
      process.exit(1);
    });
}
