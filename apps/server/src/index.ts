import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import { ALL_SEASONS_RULES } from '@rewrite-fc/engine';
import { loadServerEnv, type ServerEnv } from './config.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerCalendarRoutes } from './routes/calendar.js';
import { registerChatRoutes } from './routes/chat.js';
import { registerFlow5Routes } from './routes/flow5.js';
import { registerMultiplayerRoutes } from './routes/multiplayer.js';
import { registerRolloverRoutes } from './routes/rollover.js';
import { registerSocialRoutes } from './routes/social.js';
import { registerClubOpsRoutes } from './routes/transfers.js';
import { registerUniverseRoutes } from './routes/universes.js';
import { AuthAuditStore } from './services/authService.js';
import { ExpoPushService } from './services/pushService.js';
import { InMemoryUniverseStore } from './store/universeStore.js';
import { MatchWsGateway, registerWsHttpFallbackRoute } from './ws/matchGateway.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIST_DIR = path.resolve(__dirname, '../../mobile/dist');
const SERVER_BOOT_ID = String(Date.now());

function getCurrentBuildVersion(): string {
  const gitCommit = process.env.RENDER_GIT_COMMIT ?? process.env.BUILD_VERSION;
  const indexPath = path.join(WEB_DIST_DIR, 'index.html');
  const distStamp = fs.existsSync(indexPath)
    ? String(Math.floor(fs.statSync(indexPath).mtimeMs))
    : SERVER_BOOT_ID;
  return gitCommit ? `${gitCommit.slice(0, 12)}-${distStamp}` : `dev-${distStamp}`;
}

const MIME_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export function buildServer(
  env: ServerEnv = loadServerEnv(),
  store: InMemoryUniverseStore = new InMemoryUniverseStore(),
  authStore: AuthAuditStore = new AuthAuditStore(),
): FastifyInstance {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  app.get('/health', async () => ({
    status: 'ok',
    service: '@rewrite-fc/server',
    version: getCurrentBuildVersion(),
    displayNameMode: env.DISPLAY_NAME_MODE,
    seasonsLoaded: ALL_SEASONS_RULES.seasons.length,
    redisConfigured: Boolean(env.REDIS_URL),
    databaseConfigured: Boolean(env.DATABASE_URL),
    webBundleAvailable: fs.existsSync(path.join(WEB_DIST_DIR, 'index.html')),
  }));

  app.get('/v1/version', async (_req, reply) => {
    reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
    return {
      version: getCurrentBuildVersion(),
      service: '@rewrite-fc/server',
    };
  });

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

  registerAuthRoutes(app, authStore, env);
  registerCalendarRoutes(app, store);
  registerChatRoutes(app, store, authStore);
  registerFlow5Routes(app, store, env);
  registerUniverseRoutes(app, store, env, authStore);
  registerClubOpsRoutes(app, store);
  registerMultiplayerRoutes(app, pushService);
  registerSocialRoutes(app, pushService);
  registerRolloverRoutes(app, store);
  registerWsHttpFallbackRoute(app, wsGateway);

  // Serve exported Expo Web app at `/` and static asset paths (fallback to index.html for SPA)
  app.get('/*', async (req, reply) => {
    const reqPath = (req.url.split('?')[0] ?? '/').replace(/^\/+/, '');
    if (reqPath.startsWith('v1/') || reqPath === 'health') {
      return reply.code(404).send({ error: 'Not Found' });
    }

    const indexPath = path.join(WEB_DIST_DIR, 'index.html');
    if (!fs.existsSync(indexPath)) {
      return reply.send({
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
      });
    }

    const candidate = reqPath
      ? path.resolve(WEB_DIST_DIR, reqPath)
      : indexPath;
    const isInsideDist = candidate.startsWith(WEB_DIST_DIR);
    const fileToServe =
      isInsideDist && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
        ? candidate
        : indexPath;

    const ext = path.extname(fileToServe).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    if (ext === '.html') {
      reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    const data = fs.readFileSync(fileToServe);
    return reply.type(contentType).send(data);
  });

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
