import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required.'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long.'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
});

export function loadEnv(overrides = {}) {
  const isTest = (overrides.NODE_ENV || process.env.NODE_ENV) === 'test';
  const raw = {
    NODE_ENV: overrides.NODE_ENV ?? process.env.NODE_ENV ?? 'development',
    PORT: overrides.PORT ?? process.env.PORT ?? 5000,
    MONGODB_URI:
      overrides.MONGODB_URI ??
      process.env.MONGODB_URI ??
      (isTest ? 'mongodb://127.0.0.1:27017/applyflow_test' : undefined),
    JWT_SECRET:
      overrides.JWT_SECRET ??
      process.env.JWT_SECRET ??
      (isTest ? 'test-only-jwt-secret-must-be-at-least-32-chars-long!' : undefined),
    JWT_EXPIRES_IN: overrides.JWT_EXPIRES_IN ?? process.env.JWT_EXPIRES_IN ?? '1d',
    CLIENT_URL: overrides.CLIENT_URL ?? process.env.CLIENT_URL ?? 'http://localhost:3000',
  };

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  const allowedOrigins = parsed.data.CLIENT_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    ...parsed.data,
    isProduction: parsed.data.NODE_ENV === 'production',
    isTest: parsed.data.NODE_ENV === 'test',
    allowedOrigins,
  };
}

export const env = loadEnv();
