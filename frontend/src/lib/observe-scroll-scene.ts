export type ScenePosition = { active: boolean; visible: boolean; progress: number; rect: DOMRect };

/** Refresh after fonts/media/layout restoration too, not only window scrolling. */
export function observeScrollScene(element: HTMLElement, update: (position: ScenePosition) => void, saveData = false) {
  const motion = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
  const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
  let frame = 0, disposed = false;
  function refresh() {
    frame = 0;
    if (disposed) return;
    const rect = element.getBoundingClientRect();
    const active = motion.matches && !(saveData && connection?.saveData);
    const stage = element.firstElementChild as HTMLElement | null;
    const height = stage?.clientHeight || innerHeight;
    element.dataset.scrollActive = String(active);
    update({ active, visible: rect.bottom > 0 && rect.top < innerHeight && !document.hidden, rect,
      progress: active ? Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - height))) : 0 });
  }
  function schedule() { if (!frame && !disposed) frame = requestAnimationFrame(refresh); }
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  observer?.observe(element); observer?.observe(document.documentElement);
  addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule);
  addEventListener('pageshow', schedule); document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule); connection?.addEventListener('change', schedule);
  void document.fonts?.ready.then(schedule);
  refresh();
  return () => {
    disposed = true; cancelAnimationFrame(frame); observer?.disconnect();
    removeEventListener('scroll', schedule); removeEventListener('resize', schedule); removeEventListener('pageshow', schedule);
    document.removeEventListener('visibilitychange', schedule); motion.removeEventListener('change', schedule); connection?.removeEventListener('change', schedule);
  };
}
