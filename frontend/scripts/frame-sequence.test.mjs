import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

// Node 24 tests the actual dependency-free TS loader without a TS runner package.
const code = stripTypeScriptTypes(await readFile(new URL('../src/lib/frame-sequence.ts', import.meta.url), 'utf8'));
const { createFrameSequence } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); };

test('transient frame failures retry, paint, then allow subsequent frames', async () => {
  const attempts = new Map(), painted = [];
  const player = createFrameSequence({
    async load(index) {
      attempts.set(index, (attempts.get(index) || 0) + 1);
      if (index === 23 && attempts.get(index) === 1) throw new Error('503');
      return { close() {} };
    },
    draw: (_, index) => painted.push(index),
  });
  player.request(23); await settle();
  assert.equal(attempts.get(23), 2); assert.equal(painted.at(-1), 23);
  player.request(53); await settle(); assert.equal(painted.at(-1), 53);
  player.dispose();
});

test('one permanently missing frame cannot freeze the rest of the sequence', async () => {
  let failures = 0; const painted = [];
  const player = createFrameSequence({ async load(index) {
    if (index === 23) { failures++; throw new Error('404'); }
    return { close() {} };
  }, draw: (_, index) => painted.push(index) });
  player.request(23); await settle(); assert.equal(failures, 2);
  player.request(53); await settle(); assert.equal(painted.at(-1), 53);
  assert.equal(failures, 2); player.dispose();
});

test('evicted frames reload when scrolling backwards; cache resources close', async () => {
  let closed = 0, loadedZero = 0, inFlight = 0, peak = 0;
  const painted = [];
  const player = createFrameSequence({ async load(index) {
    inFlight++; peak = Math.max(peak, inFlight);
    await new Promise(resolve => setImmediate(resolve)); inFlight--;
    if (!index) loadedZero++;
    return { close() { closed++; } };
  }, draw: (_, index) => painted.push(index) });
  for (let index = 0; index < 30; index++) { player.request(index); await settle(); }
  assert.ok(peak <= 4); assert.ok(closed > 0);
  player.request(0); await settle();
  assert.equal(loadedZero, 2); assert.equal(painted.at(-1), 0);
  player.dispose();
});

test('disabling motion prevents stale asynchronous frames from painting', async () => {
  const pending = []; let painted = 0, closed = 0;
  const player = createFrameSequence({ load: () => new Promise(resolve => pending.push(resolve)), draw: () => { painted++; } });
  player.request(0); player.pause();
  pending.forEach(resolve => resolve({ close() { closed++; } })); await settle();
  assert.equal(painted, 0); assert.equal(closed, pending.length);
  player.dispose();
});
