import Fastify, { type FastifyInstance } from 'fastify';
import { ALL_SEASONS_RULES } from '@rewrite-fc/engine';
import { loadServerEnv, type ServerEnv } from './config.js';
import { registerMultiplayerRoutes } from './routes/multiplayer.js';
import { registerRolloverRoutes } from './routes/rollover.js';
import { registerSocialRoutes } from './routes/social.js';
import { registerClubOpsRoutes } from './routes/transfers.js';
import { registerUniverseRoutes } from './routes/universes.js';
import { ExpoPushService } from './services/pushService.js';
import { InMemoryUniverseStore } from './store/universeStore.js';
import { MatchWsGateway, registerWsHttpFallbackRoute } from './ws/matchGateway.js';

export function buildServer(
  env: ServerEnv = loadServerEnv(),
  store: InMemoryUniverseStore = new InMemoryUniverseStore(),
): FastifyInstance {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  app.get('/', async () => ({
    app: 'Rewrite FC API',
    status: 'ok',
    version: 'v1',
    endpoints: {
      health: '/health',
      seasons: '/v1/seasons',
      universes: '/v1/universes',
      leagues: '/v1/leagues',
      ws: '/v1/ws',
    },
  }));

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

  const pushService = new ExpoPushService();
  const wsGateway = new MatchWsGateway(store);

  registerUniverseRoutes(app, store, env);
  registerClubOpsRoutes(app, store);
  registerMultiplayerRoutes(app, pushService);
  registerSocialRoutes(app, pushService);
  registerRolloverRoutes(app, store);
  registerWsHttpFallbackRoute(app, wsGateway);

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
