const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_DATABASES = new Set(['acare_dev', 'acare_test']);

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];

  const nodeEnv = typeof config.NODE_ENV === 'string' ? config.NODE_ENV : 'development';
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    errors.push(`NODE_ENV must be one of ${[...ALLOWED_NODE_ENVS].join(', ')}`);
  }

  const portRaw = config.PORT;
  const port = portRaw === undefined || portRaw === '' ? 3000 : Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) {
    errors.push('PORT must be a positive integer');
  }

  const databaseUrl = config.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || databaseUrl.length === 0) {
    errors.push('DATABASE_URL is required');
  } else {
    try {
      const url = new URL(databaseUrl);
      if (url.protocol !== 'postgresql:') {
        errors.push('DATABASE_URL must use the postgresql protocol');
      }
      const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
      if (!ALLOWED_DATABASES.has(database)) {
        errors.push(`DATABASE_URL database must be one of ${[...ALLOWED_DATABASES].join(', ')}`);
      }
    } catch {
      errors.push('DATABASE_URL must be a valid PostgreSQL URL');
    }
  }

  const jwtSecret = config.JWT_ACCESS_SECRET;
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    errors.push('JWT_ACCESS_SECRET must be at least 32 characters (placeholder allowed in Tahap 1)');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment variables:\n- ${errors.join('\n- ')}`);
  }

  return config;
}
