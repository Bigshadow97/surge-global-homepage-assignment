// Real Strapi/PostgreSQL compatibility check, restricted to a newly created LOCAL schema.
// Uses metadata fixtures, not S3 uploads; preserves the original Homepage/users/tokens/submissions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { Client } = require('../cms/node_modules/pg');
const root = path.resolve(__dirname, '../cms');
const schema = `qa_homepage_media_${randomBytes(6).toString('hex')}`;
const source = fs.readFileSync(path.join(root, '.env'), 'utf8').replace(/^\uFEFF/, '');
const env = Object.fromEntries(source.split(/\r?\n/).filter(line => /^[A-Z_0-9]+=/.test(line)).map(line => {
  const i = line.indexOf('='); return [line.slice(0, i), line.slice(i + 1).replace(/^['"]|['"]$/g, '')];
}));
const host = env.DATABASE_URL ? new URL(env.DATABASE_URL).hostname : env.DATABASE_HOST;
assert.ok(['127.0.0.1', 'localhost'].includes(host), 'Local PostgreSQL required; refusing remote database');
assert.match(schema, /^qa_homepage_media_[a-f0-9]{12}$/);
const db = new Client({ connectionString: env.DATABASE_URL || undefined, host, port: Number(env.DATABASE_PORT || 5432), database: env.DATABASE_NAME, user: env.DATABASE_USERNAME, password: env.DATABASE_PASSWORD });
let app, created = false;
async function snapshot() {
  const result = {};
  for (const table of ['admin_users', 'strapi_api_tokens', 'notification_submissions', 'homepages']) {
    const exists = await db.query('select to_regclass($1) as table', [`public.${table}`]);
    if (exists.rows[0].table) result[table] = (await db.query(`select md5(coalesce(jsonb_agg(to_jsonb(t))::text, '[]')) as digest from (select * from public.${table} order by id) t`)).rows[0].digest;
  }
  return result;
}
(async () => {
  await db.connect(); const original = await snapshot();
  await db.query(`CREATE SCHEMA "${schema}"`); created = true;
  const submissionSecret = randomBytes(32).toString('hex');
  Object.assign(process.env, env, { DATABASE_SCHEMA: schema, NODE_ENV: 'production', UPLOAD_PROVIDER: 'local', STRAPI_TELEMETRY_DISABLED: 'true',
    NOTIFICATION_API_SECRET: submissionSecret, HOST: '127.0.0.1', PORT: '1339', PUBLIC_URL: 'http://127.0.0.1:1339' });
  delete process.env.RAILWAY_ENVIRONMENT_ID;
  process.chdir(root);
  const { createStrapi } = require('../cms/node_modules/@strapi/strapi');
  app = await createStrapi({ appDir: root, distDir: path.join(root, 'dist') }).load();
  assert.equal(app.config.get('database.connection.connection.schema'), schema);
  const { template, resolveMedia } = await import('../cms/scripts/homepage-seed-utils.mjs');
  const bundle = await template(root), ids = {};
  async function file(name, mime = 'image/webp') {
    return app.db.query('plugin::upload.file').create({ data: { name, hash: `local_${name.replaceAll('.', '_')}`, ext: path.extname(name), mime, size: 1, url: `/uploads/${name}`, provider: 'local', width: 1920, height: 1080 } });
  }
  for (const key of bundle.used) ids[key] = (await file(`nota-reference-${key}.webp`)).id;
  const data = resolveMedia(bundle.data, bundle.schema, bundle.schemas, ids);
  const frames = []; for (let i = 0; i < 75; i++) frames.push((await file(`${String(i).padStart(3, '0')}.webp`)).id);
  const video = await file('local-product.mp4', 'video/mp4');
  data.hero.animationFrames = frames;
  data.audiences.video = { enabled: true, file: video.id, loop: false, playLabel: 'Play footage', pauseLabel: 'Pause footage' };
  data.details.unshift(data.details.pop()); data.details[0].video = { enabled: true, file: video.id, loop: true };
  data.footer.contributorsLabel = 'Contributors'; data.footer.contributorsCloseLabel = 'Close contributors';
  const documents = app.documents('api::homepage.homepage');
  const draft = await documents.create({ status: 'draft', data });
  assert.equal(await documents.findFirst({ status: 'published' }), null);
  await documents.publish({ documentId: draft.documentId });
  const { homepagePopulate } = require('../cms/dist/src/utils/homepage-populate');
  const published = await documents.findFirst({ status: 'published', populate: homepagePopulate });
  assert.equal(published.hero.animationFrames.length, 75);
  assert.equal(published.audiences.video.file.mime, 'video/mp4');
  assert.equal(published.details[0].video.file.id, video.id);
  assert.equal(published.footer.contributorsCloseLabel, 'Close contributors');
  assert.equal(published.notification.title, bundle.data.notification.title);
  await app.listen();
  const submit = (data, authenticated = true) => fetch('http://127.0.0.1:1339/api/notification-submissions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: `Bearer ${submissionSecret}` } : {}) }, body: JSON.stringify(data),
  });
  const registration = { email: 'local-fixture@example.invalid', idempotencyKey: randomUUID(), clientHash: randomBytes(32).toString('hex') };
  assert.equal((await submit(registration, false)).status, 403);
  assert.equal((await submit({ ...registration, email: 'invalid' })).status, 400);
  const results = await Promise.all([submit(registration), submit(registration)]);
  assert.ok(results.every(response => response.status === 200));
  assert.equal(await app.db.query('api::notification-submission.notification-submission').count({ where: { email: registration.email } }), 1);
  assert.ok([404, 405].includes((await fetch('http://127.0.0.1:1339/api/notification-submissions')).status));
  console.log('PASS: real local HTTP submission policy/validation and PostgreSQL persistence; concurrent duplicate requests save one row in the disposable schema.');
  assert.deepEqual(await snapshot(), original);
  console.log('PASS: real local Strapi saves/publishes/populates 75 frames, nested videos and contributor labels; original Homepage/users/tokens/submissions unchanged. Metadata fixtures only; no S3/production writes.');
})().catch(error => {
  let message = error.message;
  for (const value of Object.values(env)) if (value.length >= 12) message = message.replaceAll(value, '[redacted]');
  console.error('Local CMS media test failed: ' + message); process.exitCode = 1;
}).finally(async () => {
  if (app) await app.destroy().catch(() => {});
  if (created) { assert.match(schema, /^qa_homepage_media_[a-f0-9]{12}$/); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
  await db.end();
});
