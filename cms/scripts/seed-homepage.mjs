import { readFile, writeFile, mkdir, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

// Strapi's CommonJS entry avoids its upstream lodash named-export ESM issue.
const require = createRequire(import.meta.url);
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const app = await createStrapi(await compileStrapi()).load();
try {
  const documents = app.documents('api::homepage.homepage');
  const existing = await documents.findFirst({ status: 'draft' });
  const published = await documents.findFirst({ status: 'published' });
  if (existing || published) {
    console.log('Homepage already exists; content and media preserved.');
  } else {
    const manifest = JSON.parse(await readFile(new URL('../data/reference-media.json', import.meta.url), 'utf8'));
    const ids = {};
    await mkdir(path.join(root, '.tmp'), { recursive: true });
    const temporary = await mkdtemp(path.join(root, '.tmp', 'reference-media-'));
    try {
      for (const [key, asset] of Object.entries(manifest)) {
        const url = new URL(asset.url);
        if (url.origin !== 'https://nota.uprock.pro' || !/\.(png|jpe?g|webp|svg)$/i.test(url.pathname)) throw new Error('Unapproved media origin.');
        const extension = path.extname(url.pathname) === '.svg' ? '.png' : path.extname(url.pathname);
        const name = `nota-reference-${key}${extension}`;
        const stored = await app.db.query('plugin::upload.file').findOne({ where: { name } });
        if (stored) { ids[key] = stored.id; continue; }
        const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
        let mimetype = response.headers.get('content-type')?.split(';')[0];
        if (!response.ok || !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(mimetype)) throw new Error(`Invalid image response for ${key}.`);
        let bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 20 * 1024 * 1024) throw new Error('Image too large.');
        if (mimetype === 'image/svg+xml') { bytes = await require('sharp')(bytes).png().toBuffer(); mimetype = 'image/png'; }
        const filepath = path.join(temporary, name);
        await writeFile(filepath, bytes);
        try {
          const [file] = await app.plugin('upload').service('upload').upload({
            data: { fileInfo: { name, alternativeText: asset.alt } },
            files: { filepath, originalFilename: name, mimetype, size: bytes.length },
          });
          ids[key] = file.id;
          console.log(`Imported permitted image: ${key}`);
        } finally { await unlink(filepath); }
      }
    } finally { await rmdir(temporary); }
    const referenceFields = new Set(['desktop', 'mobile', 'thumbnail', 'socialImage', 'logo', 'mark']);
    function resolve(value, field) {
      if (typeof value === 'string' && referenceFields.has(field)) return ids[value];
      if (Array.isArray(value)) return value.map(item => resolve(item));
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, key)]));
      return value;
    }
    const data = resolve(JSON.parse(await readFile(new URL('../data/homepage.json', import.meta.url), 'utf8')));
    await documents.create({ data, status: 'draft' });
    console.log('Created the reference homepage as a draft. Review and publish in Strapi.');
  }

  if (process.argv.includes('--configure-frontend')) {
    const destination = path.resolve(root, '../frontend/.env.local');
    let contents = '';
    try { contents = await readFile(destination, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const value = contents.match(/^STRAPI_API_TOKEN=(.*)$/m)?.[1]?.trim();
    if (value && value !== '""' && value !== "''") {
      console.log('Existing frontend token preserved.');
    } else {
      const token = await app.service('admin::api-token').create({
        kind: 'content-api', name: `Local homepage reader ${Date.now()}`,
        description: 'Local frontend: published homepage read only.',
        type: 'custom', lifespan: null, permissions: ['api::homepage.homepage.find'],
      });
      if (/^STRAPI_API_TOKEN=/m.test(contents)) contents = contents.replace(/^STRAPI_API_TOKEN=.*$/m, `STRAPI_API_TOKEN=${token.accessKey}`);
      else contents += `\nSTRAPI_API_TOKEN=${token.accessKey}\n`;
      await writeFile(destination, contents, { mode: 0o600 });
      console.log('Created a homepage-only read token and saved it to ignored frontend/.env.local. No token printed.');
    }
  }
} catch (error) {
  console.error('Homepage seed failed:', error.name, error.code || '(no code)');
  process.exitCode = 1;
} finally {
  await app.destroy();
}
