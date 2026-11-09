import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
try { process.loadEnvFile(path.join(root, '.env')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { createStrapi, compileStrapi } = require('@strapi/strapi');
const app = await createStrapi(await compileStrapi()).load();
try {
  const manifest = JSON.parse(await readFile(new URL('../data/reference-media.json', import.meta.url), 'utf8'));
  const seed = JSON.parse(await readFile(new URL('../data/homepage.json', import.meta.url), 'utf8'));
  const ids = {};
  await mkdir('.tmp', { recursive: true });
  const temporary = await mkdtemp(path.join(root, '.tmp', 'complete-media-'));
  try {
    for (const [key, asset] of Object.entries(manifest)) {
      const url = new URL(asset.url);
      if (url.origin !== 'https://nota.uprock.pro' || !/\.(png|jpe?g|webp|svg)$/i.test(url.pathname)) throw new Error('Unapproved source.');
      const ext = path.extname(url.pathname) === '.svg' ? '.png' : path.extname(url.pathname);
      const name = `nota-reference-${key}${ext}`;
      const stored = await app.db.query('plugin::upload.file').findOne({ where: { name } });
      if (stored) { ids[key] = stored.id; continue; }
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
      let mimetype = response.headers.get('content-type')?.split(';')[0];
      if (!response.ok || !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(mimetype)) throw new Error('Invalid source image.');
      let bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 20 * 1024 * 1024) throw new Error('Image exceeds limit.');
      if (mimetype === 'image/svg+xml') { bytes = await require('sharp')(bytes).png().toBuffer(); mimetype = 'image/png'; }
      const filepath = path.join(temporary, name); await writeFile(filepath, bytes);
      try {
        const [file] = await app.plugin('upload').service('upload').upload({ data: { fileInfo: { name, alternativeText: asset.alt } }, files: { filepath, originalFilename: name, mimetype, size: bytes.length } });
        ids[key] = file.id;
      } finally { await unlink(filepath); }
    }
  } finally { await rmdir(temporary); }
  const { homepagePopulate } = require(path.join(root, 'dist/src/utils/homepage-populate.js'));
  const documents = app.documents('api::homepage.homepage');
  const draft = await documents.findFirst({ status: 'draft', populate: homepagePopulate });
  const published = await documents.findFirst({ status: 'published', populate: homepagePopulate });
  if (!draft) throw new Error('Create a homepage first.');
  const system = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations']);
  function input(entry, schema) {
    const result = {};
    for (const [key, attribute] of Object.entries(schema.attributes)) {
      if (system.has(key) || entry[key] === undefined) continue;
      const value = entry[key];
      if (attribute.type === 'component') result[key] = value == null ? value : attribute.repeatable ? value.map(item => input(item, app.components[attribute.component])) : input(value, app.components[attribute.component]);
      else if (attribute.type === 'media') result[key] = value == null ? value : attribute.multiple ? value.map(item => item.id) : value.id;
      else if (attribute.type !== 'relation') result[key] = value;
    }
    return result;
  }
  function image(reference) { return { desktop: ids[reference.desktop], alt: reference.alt, decorative: false }; }
  function fill(data) {
    data.brand.mark ||= ids.mark;
    // Replace only the known original seed placeholder, never custom product media.
    if (data.product?.image?.desktop === ids.hero) data.product.image = { desktop: ids.colours, alt: manifest.colours.alt, decorative: false };
    if (data.box) for (const item of data.box.items || []) {
      const reference = seed.box.items.find(value => value.title === item.title);
      if (reference?.image && !item.image?.desktop) item.image = image(reference.image);
      if (reference?.secondaryImage && !item.secondaryImage?.desktop) item.secondaryImage = image(reference.secondaryImage);
    }
    for (const item of data.details || []) {
      const reference = seed.details.find(value => value.title === item.title);
      if (reference?.image && !item.image?.desktop) item.image = image(reference.image);
    }
    if (data.audiences && !data.audiences.image?.desktop) data.audiences.image = image(seed.audiences.image);
    if (data.footer) data.footer.builtBy ||= seed.footer.builtBy;
    return data;
  }
  const schema = app.contentType('api::homepage.homepage');
  const draftData = input(draft, schema);
  const publicData = published && input(published, schema);
  const hadDraftEdits = publicData && JSON.stringify(draftData) !== JSON.stringify(publicData);
  // Publishing uses the prior published data, never an editor's pending changes.
  if (publicData) {
    await documents.update({ documentId: draft.documentId, status: 'draft', data: fill(publicData) });
    await documents.publish({ documentId: draft.documentId });
  }
  if (!publicData || hadDraftEdits) await documents.update({ documentId: draft.documentId, status: 'draft', data: fill(draftData) });
  console.log('Missing reference media assigned; existing copy/media preserved. Pending editor draft changes preserved separately.');
} catch (error) { console.error('Media completion failed:', error.name, error.message); process.exitCode = 1; }
finally { await app.destroy(); }
