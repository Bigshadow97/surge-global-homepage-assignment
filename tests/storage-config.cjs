// Run after `npm --prefix cms run build`. Offline: no database or bucket requests.
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const project = path.resolve(__dirname, '..');
const load = Module._load;
let prepared = 0;
let location;
let uploadParams;
Module._load = function (name, ...args) {
  if (name === './utils/submission-limit') return { prepareSubmissionLimits: async () => { prepared++; } };
  if (name === '@aws-sdk/lib-storage') return { Upload: class {
    constructor(options) { uploadParams = options.params; }
    async done() { return { Location: location }; }
  } };
  return load.call(this, name, ...args);
};
const bootstrap = require(path.join(project, 'cms/dist/src/index.js')).default.bootstrap;
const providerModule = require(path.join(project, 'cms/node_modules/@strapi/provider-upload-aws-s3'));
Module._load = load;
const plugins = require(path.join(project, 'cms/dist/config/plugins.js')).default;
const middlewares = require(path.join(project, 'cms/dist/config/middlewares.js')).default;
const original = { ...process.env };
const fixture = {
  NODE_ENV: 'production', RAILWAY_ENVIRONMENT_ID: 'offline-fixture',
  UPLOAD_PROVIDER: 'aws-s3', AWS_ENDPOINT: 'https://t3.storageapi.dev', AWS_REGION: 'auto',
  AWS_BUCKET: 'storage-test-fixture', AWS_ACCESS_KEY_ID: 'offline-fixture-access-key',
  AWS_ACCESS_SECRET: 'offline-fixture-secret-not-a-credential', AWS_ACL: 'private',
  AWS_FORCE_PATH_STYLE: 'false', NOTIFICATION_API_SECRET: 'offline-fixture-notification-value-32',
  UPLOAD_BASE_URL: '',
};
const env = (name, fallback) => fixture[name] === undefined ? fallback : fixture[name];
env.bool = (name, fallback) => fixture[name] === undefined ? fallback : fixture[name] === 'true';
env.array = (name, fallback) => fixture[name] === undefined ? fallback : fixture[name].split(',');

(async () => {
  Object.assign(process.env, fixture);
  await bootstrap({ strapi: {} });
  assert.equal(prepared, 1, 'No base URL must reach normal database bootstrap');
  for (const key of ['AWS_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_ACCESS_SECRET', 'NOTIFICATION_API_SECRET']) {
    delete process.env[key];
    await assert.rejects(bootstrap({ strapi: {} }), new RegExp(key));
    process.env[key] = fixture[key];
  }
  process.env.UPLOAD_PROVIDER = 'local';
  await assert.rejects(bootstrap({ strapi: {} }), /persistent S3/);
  process.env.UPLOAD_PROVIDER = 'aws-s3';
  process.env.UPLOAD_BASE_URL = 'http://cdn.example.invalid';
  await assert.rejects(bootstrap({ strapi: {} }), /HTTPS/);
  process.env.UPLOAD_BASE_URL = 'https://cdn.example.invalid';
  await assert.rejects(bootstrap({ strapi: {} }), /Private S3/);
  process.env.AWS_ACL = '';
  await bootstrap({ strapi: {} });

  const options = plugins({ env }).upload.config.providerOptions;
  assert.equal(options.baseUrl, undefined);
  assert.equal(options.s3Options.params.ACL, 'private');
  assert.equal(options.s3Options.forcePathStyle, false);
  const provider = providerModule.init(options);
  assert.equal(provider.isPrivate(), true);
  const file = { hash: 'image_hash', ext: '.png', mime: 'image/png', buffer: Buffer.from('fixture') };
  const key = 'surge-assignment/image_hash.png';
  location = `https://${fixture.AWS_BUCKET}.t3.storageapi.dev/${key}`;
  await provider.upload(file);
  assert.equal(file.url, location, 'SDK upload Location is preserved without baseUrl');
  assert.equal(uploadParams.Bucket, fixture.AWS_BUCKET);
  assert.equal(uploadParams.Key, key);
  const signed = new URL((await provider.getSignedUrl(file)).url);
  assert.equal(signed.origin, new URL(location).origin);
  assert.ok(signed.searchParams.has('X-Amz-Signature'));
  assert.equal(signed.searchParams.get('X-Amz-Expires'), '900');
  location = '';
  await provider.upload(file);
  assert.equal(file.url, `${fixture.AWS_ENDPOINT}/${fixture.AWS_BUCKET}/${key}`);
  const csp = middlewares({ env }).find(m => m.name === 'strapi::security').config.contentSecurityPolicy.directives;
  assert.ok(csp['img-src'].includes(signed.origin));
  assert.ok(csp['media-src'].includes(new URL(fixture.AWS_ENDPOINT).origin));
  assert.ok(!csp['img-src'].includes('*'));
  console.log('PASS: optional base URL, retained persistence/credential guards, private signing, SDK Location/fallback URLs and exact-host CSP. No remote requests.');
})().catch(error => {
  console.error('Storage configuration test failed:', error.message);
  process.exitCode = 1;
}).finally(() => {
  for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
  Object.assign(process.env, original);
});
