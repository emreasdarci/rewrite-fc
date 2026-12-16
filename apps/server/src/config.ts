import { z } from 'zod';

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
  WORKER_IDLE_POLL_MS: z.coerce.number().int().positive().default(30_000),
  JWT_SECRET: z.string().min(16).default('dev-rewrite-fc-jwt-secret-change-me'),
  DISPLAY_NAME_MODE: z.enum(['real', 'alias']).default('real'),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export function loadServerEnv(env: NodeJS.ProcessEnv = process.env): ServerEnv {
  return ServerEnvSchema.parse(env);
}
