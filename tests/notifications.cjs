// Run against an already-started local frontend and CMS. Test rows are removed.
const assert = require('node:assert/strict');
const { randomUUID, createHmac, createHash } = require('node:crypto');
const path = require('node:path');
const { Client } = require('../cms/node_modules/pg');
process.loadEnvFile(path.resolve('frontend/.env.local'));
const cms = process.env.TEST_CMS_URL || process.env.STRAPI_URL;
const readToken = process.env.STRAPI_API_TOKEN;
const secret = process.env.NOTIFICATION_API_SECRET;
process.loadEnvFile(path.resolve('cms/.env'));
const base = process.env.TEST_FRONTEND_URL || 'http://127.0.0.1:3000';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Local test targets only.');
const run = randomUUID().slice(0, 8);
const emails = [];
const email = () => { const value = `assignment-${run}-${emails.length}@example.invalid`; emails.push(value); return value; };
const request = (body, extra = {}, origin = base) => fetch(`${base}/api/notifications`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Real-IP': '198.51.100.77', ...extra },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
(async () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL || undefined, host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT || 5432), database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD });
  await db.connect();
  try {
    assert.equal((await request({ email: 'invalid', idempotencyKey: randomUUID() })).status, 400);
    assert.equal((await request({}, {}, 'https://invalid.example')).status, 403);
    assert.equal((await request('x'.repeat(2050))).status, 413);
    assert.equal((await request('{}', { 'Content-Type': 'text/plain' })).status, 415);
    const bot = email();
    assert.equal((await request({ email: bot, website: 'bot', idempotencyKey: randomUUID() })).status, 200);
    assert.equal(Number((await db.query('SELECT count(*) FROM notification_submissions WHERE email = $1', [bot])).rows[0].count), 0);
    const first = email(); const key = randomUUID();
    const body = { email: `  ${first.toUpperCase()}  `, idempotencyKey: key };
    const parallel = await Promise.all([request(body), request(body)]);
    parallel.forEach(response => assert.equal(response.status, 200));
    assert.equal((await request({ email: first, idempotencyKey: randomUUID() })).status, 200);
    assert.equal(Number((await db.query('SELECT count(*) FROM notification_submissions WHERE email = $1', [first])).rows[0].count), 1);
    assert.equal((await fetch(`${cms}/api/notification-submissions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${readToken}` }, body: '{}' })).status, 403);
    assert.ok([404, 405].includes((await fetch(`${cms}/api/notification-submissions`)).status));
    // Use a distinct reserved client address to test the complete five-request window.
    for (let i = 0; i < 5; i++) assert.equal((await request({ email: email(), idempotencyKey: randomUUID() }, { 'X-Real-IP': '198.51.100.78' })).status, 200);
    assert.equal((await request({ email: email(), idempotencyKey: randomUUID() }, { 'X-Real-IP': '198.51.100.78' })).status, 429);
    console.log('PASS: validation, origin/body limits, honeypot, real persistence, concurrent retry deduplication, private CMS policy and database-backed throttling.');
  } finally {
    await db.query('DELETE FROM notification_submissions WHERE email = ANY($1::text[])', [emails]);
    for (const address of ['198.51.100.77', '198.51.100.78']) {
      const identity = createHmac('sha256', secret).update(address).digest('hex');
      const window = Math.floor(Date.now() / 900000);
      const keys = [window - 1, window, window + 1].map(w => createHash('sha256').update(`${identity}:${w}`).digest('hex'));
      await db.query('DELETE FROM notification_rate_limits WHERE key = ANY($1::text[])', [keys]);
    }
    await db.end();
    console.log('Removed only this run’s test submissions and client throttle rows.');
  }
})().catch(error => { console.error('Notification integration check failed:', error.name, error.message); process.exitCode = 1; });
