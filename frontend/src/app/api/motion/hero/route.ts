import { getHomepage } from '@/lib/homepage';
import { heroMediaSource } from '@/lib/hero-media';
import { HEADER_BYTES, MAX_BUNDLE_BYTES, packFrames } from '@/lib/motion-media';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const cache = new Map<string, { expires: number; bytes: Uint8Array<ArrayBuffer> }>();
const pending = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

async function build(urls: string[]) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
  let next = 0, total = HEADER_BYTES;
  const frames = new Array<Uint8Array>(75);
  try {
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (next < urls.length) {
        const index = next++;
        const response = await fetch(urls[index], { cache: 'no-store', redirect: 'error', signal: controller.signal });
        if (!response.ok || !response.body) throw new Error('Frame unavailable');
        const reader = response.body.getReader(), chunks: Uint8Array[] = []; let length = 0;
        while (true) {
          const { value, done } = await reader.read(); if (done) break;
          length += value.byteLength; total += value.byteLength;
          if (length > 256 * 1024 || total > MAX_BUNDLE_BYTES) { await reader.cancel(); throw new Error('Motion budget exceeded'); }
          chunks.push(value);
        }
        const frame = new Uint8Array(length); let offset = 0;
        chunks.forEach(chunk => { frame.set(chunk, offset); offset += chunk.length; }); frames[index] = frame;
      }
    }));
    return packFrames(frames);
  } finally { clearTimeout(timer); controller.abort(); }
}

export async function GET(request: Request) {
  const unavailable = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  try {
    const page = await getHomepage();
    if (page.kind !== 'ready') return unavailable(503);
    const source = heroMediaSource(page.data.hero.animationFrames);
    if (!source) return unavailable(404);
    if (new URL(request.url).searchParams.get('v') !== source.version) return unavailable(409);
    for (const [key, entry] of cache) if (entry.expires < Date.now()) cache.delete(key);
    let bytes = cache.get(source.version)?.bytes;
    if (!bytes) {
      let task = pending.get(source.version);
      if (!task) {
        if (pending.size >= 2) return unavailable(503);
        task = build(source.urls); pending.set(source.version, task);
      }
      try {
        bytes = await task;
        cache.set(source.version, { bytes, expires: Date.now() + 5 * 60 * 1000 });
        while (cache.size > 2) cache.delete(cache.keys().next().value!);
      } finally { if (pending.get(source.version) === task) pending.delete(source.version); }
    }
    return new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return unavailable(503); }
}
