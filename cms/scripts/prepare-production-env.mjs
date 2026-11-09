import { randomBytes } from 'node:crypto';
import { readFile, writeFile, access } from 'node:fs/promises';
const serverFile = new URL('../.env.railway', import.meta.url);
const frontendFile = new URL('../../frontend/.env.railway', import.meta.url);
for (const file of [serverFile, frontendFile]) {
  try { await access(file); throw new Error('Production draft already exists; preserve and edit it locally.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
let server = await readFile(new URL('../.env.production.example', import.meta.url), 'utf8');
let frontend = await readFile(new URL('../../frontend/.env.production.example', import.meta.url), 'utf8');
const random = () => randomBytes(32).toString('base64url');
const notification = random();
for (const key of ['APP_KEYS', 'API_TOKEN_SALT', 'ADMIN_JWT_SECRET', 'TRANSFER_TOKEN_SALT', 'ENCRYPTION_KEY', 'JWT_SECRET', 'NOTIFICATION_API_SECRET']) {
  const value = key === 'APP_KEYS' ? `${random()},${random()}` : key === 'NOTIFICATION_API_SECRET' ? notification : random();
  server = server.replace(new RegExp(`^${key}=$`, 'm'), `${key}=${value}`);
}
frontend = frontend.replace(/^NOTIFICATION_API_SECRET=$/m, `NOTIFICATION_API_SECRET=${notification}`);
await writeFile(serverFile, server, { flag: 'wx', mode: 0o600 });
await writeFile(frontendFile, frontend, { flag: 'wx', mode: 0o600 });
console.log('Created ignored cms/.env.railway and frontend/.env.railway with distinct production application keys. Fill real service/storage values locally; no secrets printed.');
