export type SequenceFrame = { close: () => void; bytes?: number };

/** Bounded, retryable loader. One failed frame must never poison the sequence. */
export function createFrameSequence<T extends SequenceFrame>({ load, draw, onError, schedulePaint, maxBytes = 64 * 1024 * 1024 }: {
  load: (index: number, signal: AbortSignal) => Promise<T>;
  draw: (frame: T, index: number) => void;
  onError?: (index: number) => void;
  schedulePaint?: (paint: () => void) => () => void;
  maxBytes?: number;
}) {
  const cache = new Map<number, T>();
  const pending = new Map<number, AbortController>();
  const attempts = new Map<number, number>();
  let wanted = 0, enabled = true, disposed = false, generation = 0, direction = 1, stride = 1;
  let lastPainted = -1, revision = 0, paintedRevision = -1, bytes = 0;
  let cancelPaint: (() => void) | undefined;
  function paint() {
    if (!enabled || disposed || (wanted === lastPainted && revision === paintedRevision)) return;
    let selected = wanted;
    if (!cache.has(selected) && lastPainted >= 0) {
      // Keep movement responsive while a fast gesture outpaces decoding: show
      // the closest completed pose only if it moves towards the latest target.
      selected = [...cache.keys()].filter(key => direction > 0 ? key <= wanted : key >= wanted)
        .reduce((best, key) => Math.abs(key - wanted) < Math.abs(best - wanted) ? key : best, lastPainted);
    }
    if (selected === lastPainted && revision === paintedRevision) return;
    const frame = cache.get(selected);
    if (frame) { cache.delete(selected); cache.set(selected, frame); draw(frame, selected); lastPainted = selected; paintedRevision = revision; }
  }
  function queuePaint() {
    if (wanted === lastPainted && revision === paintedRevision) return;
    if (!schedulePaint) { paint(); return; }
    if (!cancelPaint) cancelPaint = schedulePaint(() => { cancelPaint = undefined; paint(); });
  }
  function priorities() {
    // Follow direction; fast gestures predict the next target instead of decoding
    // every skipped frame. Two jobs total, including speculative neighbours.
    return [wanted, wanted + direction * stride, wanted + direction * stride * 2].filter(index => index >= 0 && index < 75);
  }
  function pump() {
    for (const index of priorities()) { if (pending.size >= 2) break; enqueue(index); }
  }
  function enqueue(index: number) {
    if (!enabled || disposed || cache.has(index) || pending.has(index) || pending.size >= 2 || (attempts.get(index) || 0) >= 2) return;
    const controller = new AbortController(), started = generation;
    pending.set(index, controller);
    attempts.set(index, (attempts.get(index) || 0) + 1);
    void load(index, controller.signal).then(frame => {
      if (disposed || !enabled || generation !== started || controller.signal.aborted) { frame.close(); return; }
      attempts.delete(index);
      cache.set(index, frame); bytes += frame.bytes || 0;
      while (cache.size > 10 || (bytes > maxBytes && cache.size > 1)) {
        const oldest = [...cache.keys()].find(key => key !== wanted)!;
        const evicted = cache.get(oldest)!; bytes -= evicted.bytes || 0; evicted.close(); cache.delete(oldest);
      }
      queuePaint();
    }).catch(() => {
      if (!controller.signal.aborted && generation === started) onError?.(index);
    }).finally(() => {
      if (pending.get(index) === controller) pending.delete(index);
      if (generation === started) pump();
    });
  }
  function pause() {
    enabled = false; generation++;
    cancelPaint?.(); cancelPaint = undefined;
    pending.forEach(controller => controller.abort()); pending.clear();
    cache.forEach(frame => frame.close()); cache.clear(); attempts.clear(); bytes = 0; lastPainted = -1;
  }
  return {
    request(index: number, redraw = false) {
      if (disposed) return;
      const delta = index - wanted;
      if (delta) { direction = Math.sign(delta); stride = Math.min(12, Math.abs(delta)); }
      enabled = true; wanted = index;
      if (redraw) revision++;
      const useful = new Set(priorities());
      for (const [key, controller] of pending) if (!useful.has(key) && Math.abs(key - wanted) > 4) {
        controller.abort(); pending.delete(key); attempts.delete(key);
      }
      queuePaint(); pump();
    },
    pause,
    dispose() { disposed = true; pause(); },
  };
}
