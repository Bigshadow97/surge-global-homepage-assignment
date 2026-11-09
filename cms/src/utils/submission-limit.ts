import type { Core } from '@strapi/strapi';
import { createHash } from 'node:crypto';

const table = () => `${process.env.DATABASE_SCHEMA || 'public'}.notification_rate_limits`;

export async function prepareSubmissionLimits(strapi: Core.Strapi) {
  await strapi.db.connection.raw(
    'CREATE TABLE IF NOT EXISTS ?? (key varchar(64) PRIMARY KEY, attempts integer NOT NULL, expires_at timestamptz NOT NULL)',
    [table()],
  );
  // Strapi's attribute validator alone is not atomic under simultaneous creates.
  const submissions = `${process.env.DATABASE_SCHEMA || 'public'}.notification_submissions`;
  await strapi.db.connection.raw('CREATE UNIQUE INDEX IF NOT EXISTS notification_email_unique ON ?? (lower(email))', [submissions]);
  await strapi.db.connection.raw('CREATE UNIQUE INDEX IF NOT EXISTS notification_idempotency_unique ON ?? (idempotency_key) WHERE idempotency_key IS NOT NULL', [submissions]);
}

async function take(strapi: Core.Strapi, identity: string, seconds: number, maximum: number) {
  const window = Math.floor(Date.now() / (seconds * 1000));
  const key = createHash('sha256').update(`${identity}:${window}`).digest('hex');
  const result = await strapi.db.connection.raw(
    'INSERT INTO ?? (key, attempts, expires_at) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET attempts = ??.attempts + 1 RETURNING attempts',
    [table(), key, new Date((window + 1) * seconds * 1000), 'notification_rate_limits'],
  );
  return result.rows[0].attempts <= maximum;
}

export async function allowSubmission(strapi: Core.Strapi, identity: string) {
  await strapi.db.connection(table()).where('expires_at', '<', new Date()).delete();
  // Database-backed limits work across application replicas; no raw IP is stored.
  return await take(strapi, identity, 900, 5) && await take(strapi, 'global', 3600, 100);
}
