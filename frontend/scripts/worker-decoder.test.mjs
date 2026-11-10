import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('worker bounds concurrent decoding, shares its bundle and skips cancelled jobs', async () => {
  const source = await readFile(new URL('../public/motion/frame-decoder.js', import.meta.url), 'utf8');
  const bundle = await readFile(new URL('../public/motion/hero.frames.bin', import.meta.url));
  let active = 0, peak = 0, bundleRequests = 0;
  const messages = [], worker = { postMessage: data => messages.push(data) };
  runInNewContext(source, { self: worker, Blob, DataView, Uint8Array, DOMException, AbortController, AbortSignal, performance,
    fetch: async url => {
      if (url.endsWith('.bin')) bundleRequests++;
      return { ok: true, arrayBuffer: async () => bundle.buffer.slice(bundle.byteOffset, bundle.byteOffset + bundle.length), blob: async () => new Blob(['fixture']) };
    },
    createImageBitmap: async () => { active++; peak = Math.max(peak, active); await new Promise(resolve => setImmediate(resolve)); active--; return { close() {} }; },
  });
  for (let index = 0; index < 10; index++) worker.onmessage({ data: { type: 'decode', id: index, index, width: 1440 } });
  worker.onmessage({ data: { type: 'cancel', id: 5 } });
  for (let i = 0; i < 50 && messages.length < 9; i++) await new Promise(resolve => setImmediate(resolve));
  assert.equal(messages.length, 9); assert.ok(messages.every(message => message.bitmap));
  assert.ok(!messages.some(message => message.id === 5));
  assert.equal(bundleRequests, 1); assert.equal(peak, 2);
});

test('CMS bundle uses one transfer without racing legacy poses; failed CMS bundle falls back atomically', async () => {
  const source = await readFile(new URL('../public/motion/frame-decoder.js', import.meta.url), 'utf8');
  const original = await readFile(new URL('../public/motion/hero.frames.bin', import.meta.url));
  for (const fail of [false, true]) {
    const requests = [], messages = [], worker = { postMessage: data => messages.push(data) };
    runInNewContext(source, { self: worker, Blob, DataView, Uint8Array, DOMException, AbortController, AbortSignal, performance,
      fetch: async url => {
        requests.push(url);
        if (fail && url.startsWith('/api/')) return { ok: false };
        return { ok: true, arrayBuffer: async () => original.buffer.slice(original.byteOffset, original.byteOffset + original.length) };
      }, createImageBitmap: async blob => ({ size: blob.size, close() {} }),
    });
    for (const index of [0, 74, 30, 0]) worker.onmessage({ data: { type: 'decode', id: messages.length + index + requests.length, index, width: 1440, bundleUrl: '/api/motion/hero?v=' + 'a'.repeat(24) } });
    for (let i = 0; i < 100 && messages.length < 4; i++) await new Promise(resolve => setImmediate(resolve));
    assert.equal(messages.length, 4); assert.ok(messages.every(m => m.bitmap));
    assert.deepEqual(requests, fail ? ['/api/motion/hero?v=' + 'a'.repeat(24), '/motion/hero.frames.bin'] : ['/api/motion/hero?v=' + 'a'.repeat(24)]);
  }
});
