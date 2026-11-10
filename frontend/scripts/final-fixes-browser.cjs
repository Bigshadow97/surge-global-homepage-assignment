/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node/Chrome fixture CLI, matching profile-scroll.cjs. */
// Local-only integration fixture: no production requests, credentials or database writes.
// node frontend/scripts/final-fixes-browser.cjs --playwright <module-path> --chrome <chrome.exe>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, values) => i % 2 ? pairs : [...pairs, [arg, values[i + 1]]], []));
const { chromium } = require(args['--playwright'] || 'playwright');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'docs/qa/final-fixes'); fs.mkdirSync(output, { recursive: true });
const seed = JSON.parse(fs.readFileSync(path.join(root, 'cms/data/homepage.json')));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'cms/data/reference-media.json')));
const audit = JSON.parse(fs.readFileSync(path.join(root, 'docs/qa/final-audit/browser-results.json')));
const secret = randomBytes(32).toString('hex'), readerToken = randomBytes(24).toString('hex');
const files = fs.readdirSync(path.join(root, 'cms/public/uploads'));
const state = { frames: false, revision: 1, failFrames: false, reorder: false, override: false, formError: false };
const summary = { mode: 'isolated local CMS/notification fixture; not production persistence', checks: [], pageErrors: [] };
const passed = name => { summary.checks.push(name); console.log('PASS: ' + name); };
let origin, frontend, browser, framesRequested = 0;
const stored = new Set();
function media(key) {
  const filename = files.find(name => name.startsWith(`nota_reference_${key}_`));
  return { id: Object.keys(manifest).indexOf(key) + 1, name: `nota-reference-${key}${path.extname(filename || '.png')}`, url: filename ? `${origin}/uploads/${filename}` : `${origin}/frames/000.webp`, alternativeText: manifest[key].alt };
}
function payload() {
  let id = 300;
  function resolve(value, field) {
    if (typeof value === 'string' && manifest[value] && ['desktop', 'mobile', 'logo', 'mark', 'thumbnail', 'socialImage'].includes(field)) return media(value);
    if (Array.isArray(value)) return value.map(item => resolve(item, field));
    if (value && typeof value === 'object') return Object.fromEntries([['id', id++], ...Object.entries(value).map(([key, item]) => [key, resolve(item, key)])]);
    return value;
  }
  const page = resolve(seed);
  page.documentId = 'local-test-document'; page.publishedAt = '2026-11-10T00:00:00.000Z';
  page.footer.contributors = audit.reference.desktop.links.filter(link => link.href.startsWith('https://telegram.me/')).map((link, i) => ({ id: i + 1, label: link.text, href: link.href }));
  if (state.frames) page.hero.animationFrames = Array.from({ length: 75 }, (_, index) => ({ id: 1000 + index, name: `${String(index).padStart(3, '0')}.webp`, mime: 'image/webp', hash: `revision-${state.revision}-${index}`, url: `${origin}/frames/${String(index).padStart(3, '0')}.webp` })).reverse();
  if (state.reorder) page.details.unshift(page.details.pop());
  if (state.override) {
    page.audiences.video = { enabled: false };
    page.details[0].video = { enabled: true, file: { id: 9000, url: `${origin}/clips/nib.mp4`, mime: 'video/mp4' }, loop: true, playLabel: 'Resume footage', pauseLabel: 'Pause footage' };
  }
  return page;
}
const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, origin || 'http://127.0.0.1');
  if (url.pathname === '/api/homepage') {
    if (request.headers.authorization !== `Bearer ${readerToken}`) { response.writeHead(403).end(); return; }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ data: payload() })); return;
  }
  if (url.pathname === '/api/notification-submissions' && request.method === 'POST') {
    assert.equal(request.headers.authorization, `Bearer ${secret}`);
    let text = ''; for await (const chunk of request) text += chunk;
    const input = JSON.parse(text);
    if (state.formError) { response.writeHead(503).end(); return; }
    assert.match(input.clientHash, /^[a-f0-9]{64}$/); assert.match(input.idempotencyKey, /^[a-f0-9-]{36}$/);
    stored.add(input.email); response.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}'); return;
  }
  let file, mime = 'image/png';
  if (/^\/uploads\/[^/]+$/.test(url.pathname)) file = path.join(root, 'cms/public', url.pathname);
  if (/^\/frames\/\d{3}\.webp$/.test(url.pathname)) {
    framesRequested++;
    if (state.failFrames) { response.writeHead(503).end(); return; }
    const name = state.revision === 2 && url.pathname.endsWith('000.webp') ? '074.webp' : path.basename(url.pathname);
    file = path.join(root, 'frontend/public/motion/hero', name); mime = 'image/webp';
  }
  if (/^\/clips\/(body|nib)\.mp4$/.test(url.pathname)) { file = path.join(root, 'frontend/public/motion', path.basename(url.pathname)); mime = 'video/mp4'; }
  if (file && fs.existsSync(file)) { response.writeHead(200, { 'Content-Type': mime }); fs.createReadStream(file).pipe(response); }
  else response.writeHead(404).end();
});
async function context(options = {}) {
  const context = await browser.newContext(options);
  await context.route('**/*', route => {
    const host = new URL(route.request().url()).hostname;
    return ['localhost', '127.0.0.1', ''].includes(host) ? route.continue() : route.abort();
  });
  context.on('page', page => page.on('pageerror', error => summary.pageErrors.push(error.message)));
  return context;
}
async function load(context) {
  const page = await context.newPage(); await page.goto('http://127.0.0.1:3105/', { waitUntil: 'networkidle' });
  assert.equal(await page.locator('h1').innerText(), seed.hero.title); return page;
}
async function seek(page, index) {
  await page.locator('section[aria-labelledby=hero-title]').evaluate((element, index) => {
    const prior = document.documentElement.style.scrollBehavior; document.documentElement.style.scrollBehavior = 'auto';
    scrollTo({ top: (element.offsetHeight - innerHeight) * .78 * index / 74, behavior: 'instant' }); document.documentElement.style.scrollBehavior = prior;
  }, index);
  await page.waitForFunction(index => document.querySelector('canvas')?.dataset.frame === String(index), index, { timeout: 15000 });
}
async function allPoses(page) { for (let i = 0; i < 75; i++) await seek(page, i); for (let i = 74; i >= 0; i--) await seek(page, i); }
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); origin = `http://127.0.0.1:${server.address().port}`;
  const log = fs.openSync(path.join(root, 'tmp/final-fixes-fixture-server.log'), 'a');
  frontend = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3105', '-H', '127.0.0.1'], {
    cwd: path.join(root, 'frontend'), windowsHide: true, stdio: ['ignore', log, log],
    env: { ...process.env, NODE_ENV: 'production', STRAPI_URL: origin, STRAPI_PUBLIC_URL: origin, MEDIA_ORIGIN: origin, STRAPI_API_TOKEN: readerToken, NOTIFICATION_API_SECRET: secret, PUBLIC_SITE_URL: 'http://127.0.0.1:3105' },
  });
  for (let i = 0; i < 50; i++) { try { if ((await fetch('http://127.0.0.1:3105/api/health')).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 200)); }
  browser = await chromium.launch({ executablePath: args['--chrome'], headless: true });
  let c = await context({ viewport: { width: 1440, height: 900 } }), p = await load(c);
  await allPoses(p); passed('legacy published payload: all 75 forward/reverse poses');
  for (const width of [1440, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    const trigger = p.getByRole('button', { name: seed.footer.builtBy, exact: true }); await trigger.click();
    const panel = p.getByRole('dialog', { name: seed.footer.builtBy, exact: true });
    assert.equal(await panel.locator('a').count(), 9);
    const bounds = await panel.boundingBox(); assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 901);
    await p.keyboard.press('Tab'); assert.ok(await panel.evaluate(e => e.contains(document.activeElement)));
    await p.screenshot({ path: path.join(output, `contributors-${width}.png`) });
    await p.keyboard.press('Escape'); assert.equal(await panel.isVisible(), false); assert.ok(await trigger.evaluate(e => e === document.activeElement));
    await trigger.click(); await p.mouse.click(0, 0); assert.equal(await panel.isVisible(), false);
    await trigger.click(); await panel.getByRole('button', { name: seed.notification.closeLabel, exact: true }).click(); assert.equal(await panel.isVisible(), false);
  }
  passed('CMS contributor links, responsive bounds, keyboard focus, Escape, outside click and close control');
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await p.locator('[data-menu-trigger]').click(); await p.locator('#mobile-navigation a').first().click();
  assert.equal(await p.locator('#mobile-navigation').evaluate(e => e.open), false); assert.ok(new URL(p.url()).hash);
  const gallery = p.locator('[aria-roledescription=carousel]').last(); await gallery.scrollIntoViewIfNeeded(); await gallery.locator('button:has(img)').last().click();
  assert.equal(await gallery.locator('[aria-live=polite]').innerText(), '5 / 5'); await gallery.focus(); await p.keyboard.press('ArrowLeft');
  assert.equal(await gallery.locator('[aria-live=polite]').innerText(), '4 / 5'); passed('mobile navigation, anchors, gallery thumbnails and keyboard');
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.locator('[data-order-trigger]:visible').first().click();
  const form = p.locator('dialog[open] form'); await form.getByRole('button').click(); assert.equal(stored.size, 0);
  await form.locator('input[type=email]').fill('invalid'); await form.getByRole('button').click(); assert.equal(stored.size, 0);
  await form.locator('input[type=email]').fill('local-fixture@example.invalid'); state.formError = true; await form.getByRole('button').click(); await form.getByRole('alert').waitFor();
  state.formError = false; await form.getByRole('button').click(); await p.locator('dialog[open] [role=status]').waitFor(); assert.equal(stored.size, 1);
  passed('client validation, local-only server forwarding, failure recovery and success; no production/DB writes'); await c.close();

  state.frames = true; state.reorder = true; state.override = true; framesRequested = 0;
  c = await context({ viewport: { width: 1440, height: 900 } }); const bundleRequests = [];
  c.on('request', request => { if (request.url().includes('/api/motion/hero?')) bundleRequests.push(request.url()); }); p = await load(c);
  await allPoses(p); assert.equal(bundleRequests.length, 1); assert.equal(framesRequested, 75);
  const firstBundle = await p.request.get(bundleRequests[0]); assert.equal(firstBundle.status(), 200);
  assert.deepEqual(await firstBundle.body(), fs.readFileSync(path.join(root, 'frontend/public/motion/hero.frames.bin'))); assert.equal(framesRequested, 75);
  const bodyCard = p.getByRole('heading', { name: seed.details[3].title, exact: true }).locator('..');
  assert.equal(await bodyCard.locator('video').count(), 1); await bodyCard.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.querySelectorAll('video')].some(v => v.src.includes('/clips/nib.mp4') && v.readyState >= 2));
  assert.equal(await p.locator('video').count(), 1); assert.equal(await bodyCard.getByRole('button', { name: 'Pause footage' }).count(), 1);
  passed('CMS-selected 75-frame bundle, bounded single transfer/cache reuse, reordered card video and disabled audience video');
  const versionOne = bundleRequests[0]; await c.close();
  state.revision = 2; c = await context({ viewport: { width: 1440, height: 900 } }); const revised = [];
  c.on('request', request => { if (request.url().includes('/api/motion/hero?')) revised.push(request.url()); }); p = await load(c); await seek(p, 0);
  assert.notEqual(revised[0], versionOne); const changedBundle = await p.request.get(revised[0]); const bytes = await changedBundle.body();
  const offset = bytes.readUInt32LE(8), length = bytes.readUInt32LE(12);
  assert.deepEqual(bytes.subarray(offset, offset + length), fs.readFileSync(path.join(root, 'frontend/public/motion/hero/074.webp')));
  assert.equal((await p.request.get(versionOne)).status(), 409);
  passed('published fixture media replacement changes pixels/version without restarting or rebuilding frontend'); await c.close();
  state.revision = 3; state.failFrames = true; c = await context({ viewport: { width: 1440, height: 900 } }); p = await load(c); await seek(p, 74); await seek(p, 0);
  passed('failed CMS frame source falls back to complete bundled legacy animation'); await c.close(); state.failFrames = false;
  c = await context({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => { window.Worker = undefined; window.createImageBitmap = undefined; }); p = await load(c); await seek(p, 23); await seek(p, 0);
  passed('CMS bundle works through main-thread Image.decode fallback when worker/bitmap APIs unavailable'); await c.close();
  c = await context({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); let workerRequests = 0;
  c.on('request', request => { if (/frame-decoder|hero.frames.bin|api\/motion\/hero/.test(request.url())) workerRequests++; }); p = await load(c);
  assert.equal(workerRequests, 0); assert.equal(await p.locator('video[src]').count(), 0); passed('reduced motion requests no frame worker/bundle/video'); await c.close();
  assert.deepEqual(summary.pageErrors, []); passed('zero browser page errors');
})().catch(error => { summary.error = error.stack; console.error(error.message); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close(); if (frontend) frontend.kill(); server.closeAllConnections(); server.close();
  fs.writeFileSync(path.join(output, 'verification.json'), JSON.stringify(summary, null, 2));
});
