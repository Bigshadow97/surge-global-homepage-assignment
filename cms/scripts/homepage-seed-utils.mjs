import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
export const digest = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
export const quote = name => `"${String(name).replaceAll('"', '""')}"`;
const system = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations']);

export async function template(root) {
  const schema = JSON.parse(await readFile(path.join(root, 'src/api/homepage/content-types/homepage/schema.json'), 'utf8'));
  const data = JSON.parse(await readFile(path.join(root, 'data/homepage.json'), 'utf8'));
  const manifest = JSON.parse(await readFile(path.join(root, 'data/reference-media.json'), 'utf8'));
  const schemas = { homepage: schema };
  const used = new Set();
  async function visit(value, model, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Invalid component: ${label}`);
    for (const key of Object.keys(value)) if (!model.attributes[key]) throw new Error(`Unknown field: ${label}.${key}`);
    for (const [key, attr] of Object.entries(model.attributes)) {
      const item = value[key];
      if (attr.required && (item === undefined || item === null || item === '')) throw new Error(`Required seed field absent: ${label}.${key}`);
      if (item == null) continue;
      if (attr.type === 'component') {
        if (!schemas[attr.component]) schemas[attr.component] = JSON.parse(await readFile(path.join(root, 'src/components', ...attr.component.split('.')) + '.json', 'utf8'));
        const items = attr.repeatable ? item : [item];
        if (!Array.isArray(items)) throw new Error(`Expected repeatable items: ${label}.${key}`);
        for (const [index, child] of items.entries()) await visit(child, schemas[attr.component], `${label}.${key}.${index}`);
      } else if (attr.type === 'media') {
        for (const asset of attr.multiple ? item : [item]) {
          if (!manifest[asset]) throw new Error(`Missing media mapping: ${label}.${key}`);
          used.add(asset);
        }
      }
    }
  }
  await visit(data, schema, 'homepage');
  return { data, manifest, schemas, used: [...used].sort(), schema };
}

export function resolveMedia(value, model, schemas, ids) {
  const output = structuredClone(value);
  for (const [key, attr] of Object.entries(model.attributes)) {
    if (output[key] == null) continue;
    if (attr.type === 'component') output[key] = attr.repeatable
      ? output[key].map(item => resolveMedia(item, schemas[attr.component], schemas, ids))
      : resolveMedia(output[key], schemas[attr.component], schemas, ids);
    if (attr.type === 'media') output[key] = attr.multiple ? output[key].map(name => ids[name]) : ids[output[key]];
  }
  return output;
}

export function disposition(state, schema) {
  if (!state.rows.length) return 'create-draft';
  // Never replace partial/editor-authored content, a published version, or multiple documents.
  if (state.rows.length !== 1 || state.components.length || state.mediaLinks.length || state.rows[0].published_at) return 'preserve';
  const row = state.rows[0];
  for (const [key, attr] of Object.entries(schema.attributes)) {
    if (system.has(key) || ['component', 'relation', 'media'].includes(attr.type)) continue;
    const column = key.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`);
    if (row[column] != null && row[column] !== '') return 'preserve';
  }
  return 'fill-empty-draft';
}

export async function downloadAsset(key, entry) {
  const url = new URL(entry.url);
  if (url.origin !== 'https://nota.uprock.pro' || !/\.(png|jpe?g|webp|svg)$/i.test(url.pathname)) throw new Error(`Unapproved source: ${key}`);
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  let type = response.headers.get('content-type')?.split(';')[0];
  if (!response.ok || !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(type)) throw new Error(`Source unavailable/invalid: ${key}`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 20 * 1024 * 1024) throw new Error(`Source exceeds 20 MiB: ${key}`);
    chunks.push(chunk);
  }
  let bytes = Buffer.concat(chunks);
  const sharp = require('sharp');
  if (type === 'image/svg+xml') { bytes = await sharp(bytes).png().toBuffer(); type = 'image/png'; }
  const metadata = await sharp(bytes).metadata();
  if (!metadata.width || !metadata.height || bytes.length > 20 * 1024 * 1024) throw new Error(`Invalid image: ${key}`);
  const ext = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' }[type];
  const hash = digest(bytes);
  return { key, name: `nota-reference-${key}-${hash.slice(0, 16)}${ext}`, hash, bytes, type, alt: entry.alt };
}

export async function allAssets(bundle) {
  const assets = [];
  const missing = [];
  for (const key of bundle.used) {
    try { assets.push(await downloadAsset(key, bundle.manifest[key])); }
    catch { missing.push(key); }
  }
  if (missing.length) throw new Error(`Missing/unavailable assets (no writes): ${missing.join(', ')}`);
  return assets;
}

export async function uploadAssets(app, assets, existing, temporary) {
  const { writeFile, unlink } = await import('node:fs/promises');
  const ids = {};
  for (const asset of assets) {
    const stored = existing.find(file => file.name === asset.name);
    if (stored) { ids[asset.key] = stored.id; continue; }
    const filepath = path.join(temporary, asset.name);
    await writeFile(filepath, asset.bytes);
    try {
      const [file] = await app.plugin('upload').service('upload').upload({
        data: { fileInfo: { name: asset.name, alternativeText: asset.alt } },
        files: { filepath, originalFilename: asset.name, mimetype: asset.type, size: asset.bytes.length },
      });
      if (!file || file.provider !== 'aws-s3') throw new Error(`Unexpected upload provider: ${asset.key}`);
      ids[asset.key] = file.id;
    } finally { await unlink(filepath); }
  }
  return ids;
}
