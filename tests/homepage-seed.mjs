// Offline unit checks; no database, credentials, reference downloads or S3 requests.
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { template, disposition, resolveMedia, uploadAssets, digest } from '../cms/scripts/homepage-seed-utils.mjs';

const bundle = await template(fileURLToPath(new URL('../cms', import.meta.url)));
const runtimeRequire = createRequire(new URL('../cms/package.json', import.meta.url));
const lock = JSON.parse(await readFile(new URL('../cms/package-lock.json', import.meta.url), 'utf8'));
for (const name of ['pg', 'sharp', '@aws-sdk/client-s3', '@strapi/strapi', '@strapi/provider-upload-aws-s3']) {
  const dependency = lock.packages[`node_modules/${name}`];
  assert.ok(dependency && !dependency.dev && !dependency.devOptional, `${name} must be a production dependency`);
  runtimeRequire.resolve(name);
}
const empty = { rows: [], components: [], mediaLinks: [] };
assert.equal(disposition(empty, bundle.schema), 'create-draft');
const draft = { ...empty, rows: [{ id: 1, document_id: 'fixture', published_at: null, statement: null }] };
assert.equal(disposition(draft, bundle.schema), 'fill-empty-draft');
assert.equal(disposition({ ...draft, components: [{ id: 1 }] }, bundle.schema), 'preserve');
assert.equal(disposition({ ...draft, mediaLinks: [{ id: 1 }] }, bundle.schema), 'preserve');
assert.equal(disposition({ ...draft, rows: [{ ...draft.rows[0], statement: 'Editor copy' }] }, bundle.schema), 'preserve');
assert.equal(disposition({ ...draft, rows: [{ ...draft.rows[0], published_at: new Date() }] }, bundle.schema), 'preserve');
assert.equal(disposition({ ...draft, rows: [draft.rows[0], { id: 2 }] }, bundle.schema), 'preserve');
assert.notEqual(digest(draft), digest({ ...draft, rows: [{ ...draft.rows[0], updated_at: 'changed' }] }));
const ids = Object.fromEntries(bundle.used.map((key, i) => [key, i + 10]));
const resolved = resolveMedia(bundle.data, bundle.schema, bundle.schemas, ids);
assert.equal(resolved.hero.title, bundle.data.hero.title);
assert.equal(resolved.hero.image.desktop, ids.hero);
assert.equal(resolved.brand.mark, ids.mark);
assert.equal(resolved.gallery.items.length, bundle.data.gallery.items.length);
assert.equal(resolved.box.items[2].secondaryImage.desktop, ids.adapterDetail);
assert.equal(bundle.used.length, 20);
const temporary = await mkdtemp(path.join(os.tmpdir(), 'seed-unit-'));
const stored = [];
let uploads = 0;
const app = { plugin: () => ({ service: () => ({ upload: async ({ data }) => {
  uploads++;
  const file = { id: uploads, name: data.fileInfo.name, provider: 'aws-s3' };
  stored.push(file);
  return [file];
} }) }) };
const assets = [{ key: 'hero', name: 'fixture-hero.png', alt: 'fixture', type: 'image/png', bytes: Buffer.from('fixture') }];
try {
  assert.equal((await uploadAssets(app, assets, stored, temporary)).hero, 1);
  assert.equal((await uploadAssets(app, assets, stored, temporary)).hero, 1);
  assert.equal(uploads, 1, 'Retry must reuse previously imported media');
} finally {
  assert.equal(path.dirname(path.resolve(temporary)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(temporary).startsWith('seed-unit-'));
  await rm(temporary, { recursive: true, force: true });
}
console.log('PASS: production runtime dependencies, 20 exact media mappings, schema-required fields, empty draft/create paths, preservation of partial/published data, change detection and retry media reuse.');
