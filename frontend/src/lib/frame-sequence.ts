export type SequenceFrame = { close: () => void };

/** Bounded, retryable loader. One failed frame must never poison the sequence. */
export function createFrameSequence<T extends SequenceFrame>({ load, draw, onError }: {
  load: (index: number, signal: AbortSignal) => Promise<T>;
  draw: (frame: T, index: number) => void;
  onError?: (index: number) => void;
}) {
  const cache = new Map<number, T>();
  const pending = new Map<number, AbortController>();
  const attempts = new Map<number, number>();
  let wanted = 0, enabled = true, disposed = false, generation = 0;
  function paint() {
    const frame = cache.get(wanted);
    if (frame) { cache.delete(wanted); cache.set(wanted, frame); draw(frame, wanted); }
  }
  function enqueue(index: number) {
    if (!enabled || disposed || cache.has(index) || pending.has(index) || pending.size >= 4 || (attempts.get(index) || 0) >= 2) return;
    const controller = new AbortController(), started = generation;
    pending.set(index, controller);
    attempts.set(index, (attempts.get(index) || 0) + 1);
    void load(index, controller.signal).then(frame => {
      if (disposed || !enabled || generation !== started) { frame.close(); return; }
      attempts.delete(index);
      cache.set(index, frame);
      while (cache.size > 10) {
        const oldest = [...cache.keys()].find(key => key !== wanted)!;
        cache.get(oldest)?.close(); cache.delete(oldest);
      }
      if (index === wanted) paint();
    }).catch(() => {
      if (!controller.signal.aborted && generation === started) onError?.(index);
    }).finally(() => {
      if (pending.get(index) === controller) pending.delete(index);
      if (generation === started) enqueue(wanted);
    });
  }
  function pause() {
    enabled = false; generation++;
    pending.forEach(controller => controller.abort()); pending.clear();
    cache.forEach(frame => frame.close()); cache.clear(); attempts.clear();
  }
  return {
    request(index: number) {
      if (disposed) return;
      enabled = true; wanted = index;
      paint(); enqueue(index);
      for (const offset of [-1, 1, 2]) if (index + offset >= 0 && index + offset < 75) enqueue(index + offset);
    },
    pause,
    dispose() { disposed = true; pause(); },
  };
}
