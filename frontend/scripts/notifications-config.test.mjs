import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
import * as crypto from 'node:crypto';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const sources = Object.fromEntries(await Promise.all([
  ['route', '../src/app/api/notifications/route.ts'], ['strapi', '../src/lib/strapi.ts'], ['email', '../src/lib/email.ts'],
  ['policy', '../../cms/src/api/notification-submission/policies/server-only.ts'],
].map(async ([name, file]) => [name, ts.transpileModule(await readFile(new URL(file, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2024 },
}).outputText])));
const site = 'https://frontend.example.invalid', cms = 'https://cms.example.invalid';
const secret = 'local-fixture-'.repeat(4); // Explicit synthetic test secret; never a live value.
function load(name, env, fetch, dependencies = {}) {
  const loaded = { exports: {} };
  runInNewContext(sources[name], { module: loaded, exports: loaded.exports, process: { env },
    require: id => id === 'node:crypto' ? crypto : id === 'server-only' ? {} : dependencies[id],
    fetch, Response, Request, URL, Buffer, AbortSignal,
  });
  return loaded.exports;
}
function gateway(env = {}, options = {}) {
  const calls = [];
  const policy = load('policy', { NOTIFICATION_API_SECRET: options.cmsSecret || secret }).default;
  const fetch = async (url, request) => {
    calls.push({ url: String(url), request });
    if (options.throwNetwork) throw new Error('Synthetic network failure');
    if (options.throwTimeout) throw new DOMException('Synthetic timeout', 'TimeoutError');
    const authorized = policy({ request: { headers: { authorization: request.headers.Authorization } } });
    return new Response(null, { status: options.status || (authorized ? 200 : 403) });
  };
  const variables = { STRAPI_URL: cms, ...env };
  const route = load('route', variables, fetch, {
    '@/lib/strapi': load('strapi', variables, fetch), '@/lib/email': load('email', variables, fetch),
  });
  return { calls, post: route.POST };
}
const registration = { email: 'local-fixture@example.invalid', idempotencyKey: '01234567-0123-4567-89ab-0123456789ab' };
const request = (body = registration, origin = site) => new Request('http://0.0.0.0:8080/api/notifications', {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

test('missing PUBLIC_SITE_URL reproduces production 403 behind a proxy, before any CMS request', async () => {
  const app = gateway({ NOTIFICATION_API_SECRET: secret });
  const response = await app.post(request());
  assert.equal(response.status, 403); assert.equal((await response.json()).code, 'forbidden'); assert.equal(app.calls.length, 0);
});
test('fixing only PUBLIC_SITE_URL leaves missing submission secret blocked with 503', async () => {
  const app = gateway({ PUBLIC_SITE_URL: site }); const response = await app.post(request());
  assert.equal(response.status, 503); assert.equal((await response.json()).code, 'unavailable'); assert.equal(app.calls.length, 0);
});
test('matching origin and existing CMS submission secret forward valid data to the actual private policy', async () => {
  const app = gateway({ PUBLIC_SITE_URL: site, NOTIFICATION_API_SECRET: secret });
  const response = await app.post(request()); assert.equal(response.status, 200); assert.equal(app.calls.length, 1);
  assert.equal(app.calls[0].url, cms + '/api/notification-submissions');
  const body = JSON.parse(app.calls[0].request.body);
  assert.equal(body.email, registration.email); assert.equal(body.idempotencyKey, registration.idempotencyKey); assert.match(body.clientHash, /^[a-f0-9]{64}$/);
});
test('invalid email and foreign origin remain blocked without contacting the CMS', async () => {
  const app = gateway({ PUBLIC_SITE_URL: site, NOTIFICATION_API_SECRET: secret });
  assert.equal((await app.post(request({ ...registration, email: 'invalid' }))).status, 400);
  assert.equal((await app.post(request(registration, 'https://foreign.example.invalid'))).status, 403);
  assert.equal(app.calls.length, 0);
});
test('CMS secret mismatch, upstream errors and network failures stay generic without exposing details', async () => {
  for (const options of [{ cmsSecret: 'different-local-fixture-'.repeat(3) }, { status: 500 }, { throwNetwork: true }, { throwTimeout: true }]) {
    const app = gateway({ PUBLIC_SITE_URL: site, NOTIFICATION_API_SECRET: secret }, options);
    const response = await app.post(request()); assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { ok: false, code: 'unavailable' });
  }
  const limited = gateway({ PUBLIC_SITE_URL: site, NOTIFICATION_API_SECRET: secret }, { status: 429 });
  const response = await limited.post(request()); assert.equal(response.status, 429); assert.equal(response.headers.get('retry-after'), '900');
});
