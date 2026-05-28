import { z } from 'zod';

/**
 * Single source of truth for environment variables. NestJS ConfigModule runs
 * `validate` at startup; an invalid/missing var fails fast with a clear error
 * instead of surfacing as a confusing runtime crash later.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PORT: z.coerce.number().min(1).max(65535).default(4000),

  DATABASE_URL: z.string().url(),
  CORS_ORIGIN: z.string().default('*'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug', 'verbose']).default('info'),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default('quran-system'),
  JWT_AUDIENCE: z.string().default('quran-system-app'),
  JWT_ACCESS_TTL: z.coerce.number().int().min(60).default(15 * 60),
  JWT_REFRESH_TTL: z.coerce.number().int().min(3600).default(7 * 24 * 60 * 60),

  COOKIE_DOMAIN: z.string().optional(),

  // Absolute path to the built SPA (ui/dist). When set, the API also serves
  // the frontend as static files (SPA fallback), so a single process handles
  // both /api/* and /. Unset in dev — Vite serves the UI separately.
  UI_DIST_PATH: z.string().optional(),

  // Owner bootstrap (used by the startup seeder)
  OWNER_NAME: z.string().default('System Owner'),
  OWNER_USERNAME: z.string().default('owner'),
  OWNER_PASSWORD: z.string().min(8).default('ChangeMe123!'),
  OWNER_EMAIL: z.string().email().optional(),
  OWNER_PHONE: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validate(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    // eslint-disable-next-line no-console
    console.error('❌ Invalid environment configuration:', result.error.format());
    throw new Error('Invalid environment configuration');
  }

  return result.data;
}
