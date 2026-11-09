import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { digest, quote, template, disposition, allAssets, resolveMedia, uploadAssets } from './homepage-seed-utils.mjs';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const confirmation = args.find(arg => arg.startsWith('--confirm='))?.slice('--confirm='.length);
if (args.some(arg => !['--dry-run', '--apply'].includes(arg) && !arg.startsWith('--confirm=')) || (apply && args.includes('--dry-run'))) {
  console.error('Use --dry-run (default), or --apply --confirm=<digest-from-dry-run>.');
  process.exit(1);
}
// Railway must use its own injected variables. Never load a local env file there.
if (process.env.NODE_ENV !== 'production' && !process.env.RAILWAY_ENVIRONMENT_ID) {
  try { process.loadEnvFile(path.join(root, '.env')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const { Client } = require('pg');
const schema = process.env.DATABASE_SCHEMA || 'public';
const table = name => `${quote(schema)}.${quote(name)}`;
const db = new Client({
  connectionString: process.env.DATABASE_URL || undefined,
  host: process.env.DATABASE_HOST || '127.0.0.1', port: Number(process.env.DATABASE_PORT || 5432),
  database: process.env.DATABASE_NAME || 'surge_homepage', user: process.env.DATABASE_USERNAME || 'surge',
  password: process.env.DATABASE_PASSWORD || '', connectionTimeoutMillis: 10000,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false', ca: process.env.DATABASE_SSL_CA || undefined } : false,
});
let app, temporary, locked = false;
async function state(client = db, knex = false) {
  const run = async (sql, bindings = []) => (knex ? await client.raw(sql, bindings) : await client.query(sql, bindings)).rows;
  return {
    rows: await run(`SELECT * FROM ${table('homepages')} ORDER BY id`),
    components: await run(`SELECT * FROM ${table('homepages_cmps')} ORDER BY id`),
    mediaLinks: await run(`SELECT * FROM ${table('files_related_mph')} WHERE related_type = 'api::homepage.homepage' ORDER BY id`),
  };
}
try {
  if (apply && (!confirmation || process.env.NODE_ENV !== 'production' || !process.env.RAILWAY_ENVIRONMENT_ID)) throw new Error('Writes require Railway production and --confirm=<digest> from its dry-run.');
  if ((process.env.NODE_ENV === 'production' || process.env.RAILWAY_ENVIRONMENT_ID) &&
    (process.env.UPLOAD_PROVIDER !== 'aws-s3' || process.env.AWS_ACL !== 'private' || process.env.UPLOAD_BASE_URL ||
      !['AWS_BUCKET', 'AWS_ENDPOINT', 'AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_ACCESS_SECRET'].every(key => process.env[key]))) {
    throw new Error('Private production seed requires aws-s3, AWS_ACL=private, blank UPLOAD_BASE_URL and all bucket credentials/endpoint/region.');
  }
  const bundle = await template(root);
  await db.connect();
  if (apply) {
    locked = (await db.query('SELECT pg_try_advisory_lock(1937076839, 1752132965) AS locked')).rows[0].locked;
    if (!locked) throw new Error('Another homepage seeder is running; no writes made.');
  }
  await db.query('BEGIN READ ONLY');
  let snapshot, identity, existing;
  try {
    snapshot = await state();
    identity = (await db.query('SELECT current_database() AS db, inet_server_addr() AS server, inet_server_port() AS port')).rows[0];
    const action = disposition(snapshot, bundle.schema);
    console.log(`Homepage: ${action}; ${bundle.used.length} mapped assets; schema and required seed fields checked.`);
    if (action === 'preserve') {
      console.log('NO-OP: existing content/published versions preserved. No media uploads, updates or publishing.');
      await db.query('ROLLBACK');
      process.exitCode = 0;
    } else {
      existing = (await db.query(`SELECT id, name, provider, url, hash, ext FROM ${table('files')} ORDER BY id`)).rows;
      await db.query('ROLLBACK');
      const assets = await allAssets(bundle);
      const reusable = existing.filter(file => assets.some(asset => asset.name === file.name));
      if (new Set(reusable.map(file => file.name)).size !== reusable.length || reusable.some(file => file.provider !== 'aws-s3')) throw new Error('Ambiguous media names/provider; no writes made.');
      // Check actual remote objects before reusing records left by an interrupted run.
      if (reusable.length) {
        const { S3Client, HeadObjectCommand } = require('@aws-sdk/client-s3');
        const client = new S3Client({ endpoint: process.env.AWS_ENDPOINT, region: process.env.AWS_REGION,
          forcePathStyle: process.env.AWS_FORCE_PATH_STYLE === 'true', credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_ACCESS_SECRET,
          } });
        try {
          for (const file of reusable) {
            const asset = assets.find(item => item.name === file.name);
            const key = [process.env.UPLOAD_ROOT_PATH || 'surge-assignment', file.path, `${file.hash}${file.ext}`].filter(Boolean).join('/');
            // Strapi may optimize original image bytes, so source SHA identifies the
            // import name, not the post-optimization S3 object's byte checksum.
            let response;
            try { response = await client.send(new HeadObjectCommand({ Bucket: process.env.AWS_BUCKET, Key: key }), { abortSignal: AbortSignal.timeout(30000) }); }
            catch { throw new Error(`Stored asset unavailable or access denied: ${asset.key}`); }
            if (!response.ContentLength || response.ContentLength > 20 * 1024 * 1024 || response.ContentType !== asset.type) throw new Error(`Stored asset metadata differs: ${asset.key}`);
          }
        } finally { client.destroy(); }
      }
      const plan = digest({ version: 1, identity, schema, target: snapshot, template: bundle.data, schemas: bundle.schemas,
        storage: { bucket: process.env.AWS_BUCKET, endpoint: process.env.AWS_ENDPOINT, region: process.env.AWS_REGION,
          root: process.env.UPLOAD_ROOT_PATH || 'surge-assignment', pathStyle: process.env.AWS_FORCE_PATH_STYLE === 'true' },
        assets: assets.map(({ key, name, hash }) => ({ key, name, hash })), reusable });
      console.log(`Assets verified: ${assets.length}; reuse ${reusable.length}; upload ${assets.length - reusable.length}. Missing assets: none.`);
      if (!apply) {
        console.log(`DRY-RUN: no database/S3 writes, no Strapi bootstrap. Confirmation digest: ${plan}`);
        console.log(`After reviewing target/backup: npm run seed:homepage:production -- --apply --confirm=${plan}`);
      } else {
        if (confirmation !== plan) throw new Error('Confirmation differs from current plan; run dry-run again. No writes made.');
        // Only after explicit target-specific confirmation may normal Strapi bootstrap run.
        const { createStrapi } = require('@strapi/strapi');
        app = await createStrapi({ appDir: root, distDir: path.join(root, 'dist') }).load();
        if (app.config.get('plugin::upload.provider') !== 'aws-s3' || !await app.plugin('upload').provider.isPrivate()) throw new Error('Active provider is not private aws-s3; no seed writes.');
        if (digest(await state()) !== digest(snapshot)) throw new Error('Homepage changed during initialization; no seed writes.');
        temporary = await mkdtemp(path.join(os.tmpdir(), 'surge-homepage-seed-'));
        const ids = await uploadAssets(app, assets, reusable, temporary);
        const data = resolveMedia(bundle.data, bundle.schema, bundle.schemas, ids);
        await app.db.transaction(async ({ trx }) => {
          // Short table lock prevents a simultaneous editor save/create from being overwritten.
          await trx.raw(`LOCK TABLE ${table('homepages')} IN SHARE ROW EXCLUSIVE MODE`);
          if (digest(await state(trx, true)) !== digest(snapshot)) throw new Error('Homepage changed during upload; draft not changed. Uploaded assets are retained for a safe retry.');
          const docs = app.documents('api::homepage.homepage');
          if (action === 'fill-empty-draft') await docs.update({ documentId: snapshot.rows[0].document_id, status: 'draft', data });
          else await docs.create({ status: 'draft', data });
        });
        console.log('DONE: reference Homepage draft filled. No publishing; review it in Content Manager. Subsequent runs preserve it.');
      }
    }
  } catch (error) { await db.query('ROLLBACK').catch(() => {}); throw error; }
} catch (error) {
  // Do not echo driver/SDK messages, URLs, environment values or connection strings.
  const safe = error.message && /^(Writes require|Private production seed|Another homepage|Required seed|Unknown field|Missing media|Invalid component|Expected repeatable|Unapproved source|Missing\/unavailable assets|Ambiguous media|Stored asset unavailable|Stored asset metadata differs|Confirmation differs|Active provider|Homepage changed|Unexpected upload provider)/.test(error.message);
  console.error(safe ? error.message : `Seed stopped (${error.name || 'Error'}); inspect connectivity/configuration privately. Existing content was not replaced. A failed apply can leave imported media for reuse; rerun dry-run.`);
  process.exitCode = 1;
} finally {
  if (temporary) {
    const resolved = path.resolve(temporary);
    if (path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('surge-homepage-seed-')) throw new Error('Unsafe temporary cleanup path.');
    await rm(resolved, { recursive: true, force: true }).catch(() => { console.error('Temporary cleanup failed; inspect the seed temporary directory locally.'); process.exitCode = 1; });
  }
  if (app) await app.destroy().catch(() => { console.error('CMS shutdown failed; no further writes attempted.'); process.exitCode = 1; });
  if (locked) await db.query('SELECT pg_advisory_unlock(1937076839, 1752132965)').catch(() => {});
  await db.end().catch(() => {});
}
