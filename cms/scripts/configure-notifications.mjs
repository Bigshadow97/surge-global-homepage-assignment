import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
const cms = new URL('../.env', import.meta.url);
const frontend = new URL('../../frontend/.env.local', import.meta.url);
let server = await readFile(cms, 'utf8');
let client = await readFile(frontend, 'utf8');
const existing = server.match(/^NOTIFICATION_API_SECRET=(.*)$/m)?.[1]?.trim().replace(/^(['"])(.*)\1$/, '$2');
const secret = existing && existing.length >= 32 ? existing : randomBytes(32).toString('hex');
const set = (text, key, value) => new RegExp(`^${key}=`, 'm').test(text)
  ? text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`)
  : `${text}\n${key}=${value}\n`;
server = set(server, 'NOTIFICATION_API_SECRET', secret);
client = set(client, 'NOTIFICATION_API_SECRET', secret);
await writeFile(cms, server, { mode: 0o600 });
await writeFile(frontend, client, { mode: 0o600 });
console.log('Shared notification secret configured in ignored local env files; no credential printed. Restart both services.');
