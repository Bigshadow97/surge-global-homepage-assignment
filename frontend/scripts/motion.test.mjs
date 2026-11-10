import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../public/motion/', import.meta.url);
test('all 75 pre-rendered product frames ship as valid WebP assets', async () => {
  const files = (await readdir(new URL('hero/', root))).sort();
  assert.deepEqual(files, Array.from({ length: 75 }, (_, i) => `${String(i).padStart(3, '0')}.webp`));
  let total = 0;
  for (const file of files) {
    const bytes = await readFile(new URL(`hero/${file}`, root));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
    total += bytes.length;
  }
  assert.ok(total < 2 * 1024 * 1024, 'Sequence must remain within its compressed transfer budget');
});
test('both lazy-loaded product clips ship as MP4 media', async () => {
  for (const name of ['nib', 'body']) {
    const bytes = await readFile(new URL(`${name}.mp4`, root));
    assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
    assert.ok(bytes.length > 1000 && bytes.length < 4 * 1024 * 1024);
  }
});
