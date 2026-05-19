type NodeEnv = 'development' | 'test' | 'production';

export interface EnvironmentVariables {
  NODE_ENV: NodeEnv;
  PORT: number;
  DATABASE_URL: string;
  DIRECT_URL?: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  APP_NAME: string;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const errors: string[] = [];
  const nodeEnv = getNodeEnv(config.NODE_ENV, errors);
  const port = getPort(config.PORT, errors);
  const databaseUrl = getRequiredString(config.DATABASE_URL, 'DATABASE_URL', errors);
  const jwtSecret = getRequiredString(config.JWT_SECRET, 'JWT_SECRET', errors);
  const jwtExpiresIn = getOptionalString(config.JWT_EXPIRES_IN, '1h');
  const appName = getOptionalString(config.APP_NAME, 'backend-boilerplate');
  const directUrl = getOptionalString(config.DIRECT_URL, undefined);

  if (jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment variables: ${errors.join(', ')}`);
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: port,
    DATABASE_URL: databaseUrl,
    DIRECT_URL: directUrl,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    APP_NAME: appName,
  };
}

function getNodeEnv(value: unknown, errors: string[]): NodeEnv {
  const fallback = 'development';

  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  if (value === 'development' || value === 'test' || value === 'production') {
    return value;
  }

  errors.push('NODE_ENV must be one of development, test, production');
  return fallback;
}

function getPort(value: unknown, errors: string[]): number {
  const fallback = 3000;

  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
    return parsed;
  }

  errors.push('PORT must be an integer between 1 and 65535');
  return fallback;
}

function getRequiredString(value: unknown, name: string, errors: string[]): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }

  errors.push(`${name} is required`);
  return '';
}

function getOptionalString(value: unknown, fallback: string): string;
function getOptionalString(value: unknown, fallback: undefined): string | undefined;
function getOptionalString(value: unknown, fallback: string | undefined): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }

  return fallback;
}
