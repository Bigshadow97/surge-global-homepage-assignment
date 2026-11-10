import { bundleFrame, MAX_BUNDLE_BYTES } from './motion-media';
export type DecodedFrame = { image: CanvasImageSource; width: number; height: number; bytes: number; close: () => void };

/** Lazy worker: mobile/reduced-motion users never instantiate it. */
export function createFrameDecoder(bundleUrl?: string) {
  type Job = { resolve: (image: ImageBitmap) => void; reject: (error: Error) => void };
  let worker: Worker | undefined, unsupported = false, sequence = 0;
  const jobs = new Map<number, Job>();
  let fallbackBundle: Promise<ArrayBuffer | null> | undefined;
  const wrap = (image: ImageBitmap): DecodedFrame => ({ image, width: image.width, height: image.height, bytes: image.width * image.height * 4, close: () => image.close() });
  function unavailable() {
    unsupported = true; worker?.terminate(); worker = undefined;
    jobs.forEach(job => job.reject(new Error('Worker unavailable'))); jobs.clear();
  }
  function start() {
    if (worker || unsupported) return;
    try {
      worker = new Worker('/motion/frame-decoder.js');
      worker.onmessage = ({ data }: MessageEvent<{ id: number; bitmap?: ImageBitmap; unsupported?: boolean; error?: boolean }>) => {
        if (data.unsupported) { unavailable(); return; }
        const job = jobs.get(data.id);
        if (!job) { data.bitmap?.close(); return; }
        jobs.delete(data.id);
        if (data.bitmap) job.resolve(data.bitmap); else job.reject(new Error('Frame unavailable'));
      };
      worker.onerror = event => { event.preventDefault(); unavailable(); };
    } catch { unavailable(); }
  }
  async function fallback(index: number, signal: AbortSignal, width: number): Promise<DecodedFrame> {
    let blob: Blob | undefined;
    if (bundleUrl) {
      fallbackBundle ||= fetch(bundleUrl, { signal: AbortSignal.timeout(15000) }).then(async response => {
        if (!response.ok) return null;
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength > MAX_BUNDLE_BYTES) return null;
        bundleFrame(buffer, 0); return buffer;
      }).catch(() => null);
      const buffer = await fallbackBundle;
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      if (buffer) blob = bundleFrame(buffer, index);
    }
    if (!blob) {
      const response = await fetch(`/motion/hero/${String(index).padStart(3, '0')}.webp`, { signal });
      if (!response.ok) throw new Error('Frame unavailable');
      blob = await response.blob();
    }
    if (typeof createImageBitmap === 'function') {
      try { return wrap(await createImageBitmap(blob, { resizeWidth: width })); }
      catch { return wrap(await createImageBitmap(blob)); }
    }
    const url = URL.createObjectURL(blob), image = new Image();
    try { image.src = url; await image.decode(); }
    catch (error) { URL.revokeObjectURL(url); throw error; }
    return { image, width: image.naturalWidth, height: image.naturalHeight, bytes: image.naturalWidth * image.naturalHeight * 4,
      close: () => { URL.revokeObjectURL(url); image.src = ''; } };
  }
  return {
    async load(index: number, signal: AbortSignal): Promise<DecodedFrame> {
      const width = Math.min(1920, Math.round(innerWidth * Math.min(devicePixelRatio || 1, 1.5)));
      start();
      if (!worker) return fallback(index, signal, width);
      const id = ++sequence;
      const abort = () => { worker?.postMessage({ type: 'cancel', id }); jobs.get(id)?.reject(new DOMException('Aborted', 'AbortError')); jobs.delete(id); };
      try {
        const image = await new Promise<ImageBitmap>((resolve, reject) => {
          jobs.set(id, { resolve, reject }); signal.addEventListener('abort', abort, { once: true });
          if (signal.aborted) abort(); else worker!.postMessage({ type: 'decode', id, index, width, bundleUrl });
        });
        return wrap(image);
      } catch (error) {
        if (unsupported && !signal.aborted) return fallback(index, signal, width);
        throw error;
      } finally { signal.removeEventListener('abort', abort); }
    },
    dispose() { worker?.terminate(); worker = undefined; fallbackBundle = undefined; jobs.forEach(job => job.reject(new DOMException('Aborted', 'AbortError'))); jobs.clear(); },
  };
}
