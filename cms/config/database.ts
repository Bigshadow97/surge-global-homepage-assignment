import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Database<'postgres'> => {
  if (env('DATABASE_CLIENT', 'postgres') !== 'postgres') {
    throw new Error('This project requires PostgreSQL (DATABASE_CLIENT=postgres).');
  }

  const connectionString = env('DATABASE_URL') || undefined;
  const ssl = env.bool('DATABASE_SSL', false)
    ? {
        rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
        ca: env('DATABASE_SSL_CA') || undefined,
      }
    : false;

  return {
    connection: {
      client: 'postgres',
      connection: {
        connectionString,
        host: env('DATABASE_HOST', '127.0.0.1'),
        port: env.int('DATABASE_PORT', 5432),
        database: env('DATABASE_NAME', 'surge_homepage'),
        user: env('DATABASE_USERNAME', 'surge'),
        password: env('DATABASE_PASSWORD', ''),
        schema: env('DATABASE_SCHEMA', 'public'),
        ssl,
      },
      pool: {
        min: env.int('DATABASE_POOL_MIN', 0),
        max: env.int('DATABASE_POOL_MAX', 5),
      },
      acquireConnectionTimeout: env.int('DATABASE_CONNECTION_TIMEOUT', 10000),
    },
  };
};

export default config;
