import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const destination = new URL('.env', root);
let contents = await readFile(new URL('.env.example', root), 'utf8');
for (const key of [
  'APP_KEYS', 'API_TOKEN_SALT', 'ADMIN_JWT_SECRET',
  'TRANSFER_TOKEN_SALT', 'ENCRYPTION_KEY', 'JWT_SECRET', 'NOTIFICATION_API_SECRET',
]) {
  const secret = () => randomBytes(32).toString('base64');
  const value = key === 'APP_KEYS' ? `${secret()},${secret()}` : secret();
  contents = contents.replace(new RegExp(`^${key}=$`, 'm'), `${key}=${value}`);
}
try {
  await writeFile(destination, contents, { flag: 'wx', mode: 0o600 });
  console.log('Created cms/.env with random application secrets. Set your PostgreSQL credentials.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('cms/.env already exists; preserved without changes.');
}
