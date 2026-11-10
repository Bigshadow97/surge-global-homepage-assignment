// Fetch, resize and decode off the main thread; transfer ownership, never copy pixels.
const jobs = new Map(), queue = [], blobs = new Map();
let active = 0, encodedBytes = 0;
let bundle;
let source = '/motion/hero.frames.bin', initialized = false;
const MAX_ENCODED_BYTES = 2 * 1024 * 1024;
function store(index, blob) {
  encodedBytes -= blobs.get(index)?.size || 0; blobs.set(index, blob); encodedBytes += blob.size;
  while (encodedBytes > MAX_ENCODED_BYTES && blobs.size > 1) { const first = blobs.keys().next().value; encodedBytes -= blobs.get(first).size; blobs.delete(first); }
}
function loadBundle() {
  if (!bundle) bundle = (async () => {
    async function read(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Bundle unavailable');
    const buffer = await response.arrayBuffer(), view = new DataView(buffer);
    if (buffer.byteLength < 608 || buffer.byteLength > MAX_ENCODED_BYTES || view.getUint32(0) !== 0x4e4f5441 || view.getUint16(4, true) !== 75 || view.getUint16(6, true) !== 1) throw new Error('Invalid bundle');
    const frames = [];
    let previousEnd = 608;
    for (let index = 0; index < 75; index++) {
      const offset = view.getUint32(8 + index * 8, true), length = view.getUint32(12 + index * 8, true);
      if (offset !== previousEnd || !length || offset + length > buffer.byteLength) throw new Error('Invalid frame');
      frames.push(new Blob([new Uint8Array(buffer, offset, length)], { type: 'image/webp' }));
      previousEnd = offset + length;
    }
    frames.forEach((frame, index) => store(index, frame));
    }
    try { await read(source); }
    catch (error) { if (source === '/motion/hero.frames.bin') throw error; await read('/motion/hero.frames.bin'); }
  })().catch(() => {}); // Individual frames remain a complete fallback.
  return bundle;
}
self.onmessage = ({ data }) => {
  if (data.type === 'cancel') { const job = jobs.get(data.id); if (job) { job.cancelled = true; job.controller.abort(); } return; }
  if (!initialized) {
    initialized = true;
    if (typeof data.bundleUrl === 'string' && /^\/api\/motion\/hero\?v=[a-f0-9]{24}$/.test(data.bundleUrl)) source = data.bundleUrl;
  }
  const job = { ...data, controller: new AbortController(), cancelled: false };
  jobs.set(job.id, job); queue.push(job); pump();
};
function pump() {
  while (active < 2 && queue.length) {
    const job = queue.shift();
    if (job.cancelled) { jobs.delete(job.id); continue; }
    active++;
    void decode(job).finally(() => { active--; jobs.delete(job.id); pump(); });
  }
}
function abortable(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'));
    if (signal.aborted) { abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    promise.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
  });
}
async function decode(job) {
  try {
    if (typeof createImageBitmap !== 'function') { self.postMessage({ id: job.id, unsupported: true }); return; }
    let blob = blobs.get(job.index);
    if (!blob) {
      // CMS frames share one same-origin binary transfer; never mix them with raced legacy frames.
      if (source !== '/motion/hero.frames.bin') {
        await abortable(loadBundle(), job.controller.signal);
        blob = blobs.get(job.index);
      }
    }
    if (!blob) {
      // Do not wait for the full bundle to display the first demanded image.
      // Once streamed, all reverse-scroll frames are available without 75 RTTs.
      blob = await abortable(Promise.any([
        loadBundle().then(() => { const value = blobs.get(job.index); if (!value) throw new Error('Frame absent'); return value; }),
        (async () => {
          const response = await fetch(`/motion/hero/${String(job.index).padStart(3, '0')}.webp`, { signal: job.controller.signal });
          if (!response.ok) throw new Error('Frame unavailable');
          return response.blob();
        })(),
      ]), job.controller.signal);
      store(job.index, blob);
    }
    const start = performance.now();
    let bitmap;
    try { bitmap = await createImageBitmap(blob, { resizeWidth: job.width }); }
    catch { bitmap = await createImageBitmap(blob); }
    if (job.cancelled) bitmap.close();
    else self.postMessage({ id: job.id, bitmap, decodeMs: performance.now() - start }, [bitmap]);
  } catch {
    if (!job.cancelled) self.postMessage({ id: job.id, error: true });
  }
}
