import { registerAs } from '@nestjs/config';

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: positiveInteger('PORT', 3000),
  apiPrefix: 'api/v1',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:8081',
  corsExposedHeaders: process.env.CORS_EXPOSED_HEADERS ?? 'X-Total-Count',
}));
