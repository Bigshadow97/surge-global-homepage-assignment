import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
const source = stripTypeScriptTypes(await readFile(new URL('../src/lib/motion-media.ts', import.meta.url), 'utf8'));
const media = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

test('CMS frames have a stable numeric order; incomplete, duplicate and non-WebP sets fall back', () => {
  const frames = Array.from({ length: 75 }, (_, i) => ({ id: i + 1, name: `${String(i).padStart(3, '0')}.webp`, mime: 'image/webp', url: `/uploads/${i}.webp` }));
  assert.deepEqual(media.orderedHeroFrames([...frames].reverse()), frames);
  assert.equal(media.orderedHeroFrames(frames.slice(1)), null);
  assert.equal(media.orderedHeroFrames([...frames.slice(0, 74), frames[0]]), null);
  assert.equal(media.orderedHeroFrames(frames.map((f, i) => i === 2 ? { ...f, mime: 'image/png' } : f)), null);
});

test('CMS bundle packing preserves every source byte and existing format/budget', async () => {
  const frames = await Promise.all(Array.from({ length: 75 }, (_, i) => readFile(new URL(`../public/motion/hero/${String(i).padStart(3, '0')}.webp`, import.meta.url))));
  const packed = media.packFrames(frames);
  assert.deepEqual(Buffer.from(packed), await readFile(new URL('../public/motion/hero.frames.bin', import.meta.url)));
  for (const i of [0, 37, 74]) assert.deepEqual(Buffer.from(await media.bundleFrame(packed.buffer, i).arrayBuffer()), frames[i]);
  assert.throws(() => media.packFrames(frames.slice(1)));
  assert.throws(() => media.packFrames(frames.map(() => new Uint8Array(30000))));
  assert.throws(() => media.bundleFrame(new ArrayBuffer(20), 0));
});

test('legacy body footage follows the original media identity after reorder, not arbitrary cards', () => {
  const body = { id: 1, url: '/uploads/body.png', name: 'nota-reference-body-0123456789abcdef.png' };
  const other = { id: 2, url: '/uploads/new-card.png', name: 'new-card.png' };
  assert.ok(media.legacyBodyVideo(body)); assert.ok(media.legacyBodyVideo({ ...body, name: 'nota-reference-body.png' }));
  assert.equal(media.legacyBodyVideo(other), false);
  assert.deepEqual([other, body, other, other].map(media.legacyBodyVideo), [false, true, false, false]);
});
