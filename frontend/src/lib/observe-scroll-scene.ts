export type ScenePosition = { active: boolean; visible: boolean; progress: number; rect: DOMRect; stageHeight: number };
type Subscription = {
  element: HTMLElement; update: (position: ScenePosition) => void; saveData: boolean;
  active: boolean; top: number; width: number; height: number; stageHeight: number; x: number;
  previous?: ScenePosition;
};

// One read phase, then one write phase for every scene. Scrolling uses cached
// document coordinates; no per-scene getBoundingClientRect/clientHeight reads.
const subscriptions = new Set<Subscription>();
let schedule: (() => void) | undefined, refresh: (() => void) | undefined, release: (() => void) | undefined;
function start() {
  const motion = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
  const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
  let frame = 0, dirty = true, stopped = false;
  schedule = () => { if (!frame && !stopped) frame = requestAnimationFrame(tick); };
  refresh = () => { dirty = true; schedule?.(); };
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => refresh?.());
  resize?.observe(document.documentElement);
  function tick() {
    frame = 0;
    if (stopped) return;
    const y = scrollY, viewport = innerHeight, hidden = document.hidden;
    // Mode attributes can affect geometry, but only change on preferences/resize.
    for (const item of subscriptions) {
      const active = motion.matches && !(item.saveData && connection?.saveData);
      if (active !== item.active || !item.element.hasAttribute('data-scroll-active')) {
        item.active = active; item.element.dataset.scrollActive = String(active); dirty = true;
      }
    }
    const layoutChanged = dirty;
    if (dirty) {
      for (const item of subscriptions) {
        const rect = item.element.getBoundingClientRect();
        item.top = rect.top + y; item.width = rect.width; item.height = rect.height; item.x = rect.x;
        item.stageHeight = (item.element.firstElementChild as HTMLElement | null)?.clientHeight || viewport;
      }
      dirty = false;
    }
    // No DOM measurement below this point. Callbacks may safely update styles.
    for (const item of subscriptions) {
      const top = item.top - y;
      const visible = top + item.height > 0 && top < viewport && !hidden;
      const progress = item.active ? Math.round(Math.max(0, Math.min(1, -top / Math.max(1, item.height - item.stageHeight))) * 10000) / 10000 : 0;
      const old = item.previous;
      if (!layoutChanged && old?.visible === visible && old.active === item.active && old.progress === progress) continue;
      if (old?.visible !== visible) item.element.dataset.sceneVisible = String(visible);
      const position = { active: item.active, visible, progress, rect: new DOMRect(item.x, top, item.width, item.height), stageHeight: item.stageHeight };
      item.previous = position; item.update(position);
    }
  }
  const enqueue = () => schedule?.(), invalidate = () => refresh?.();
  const mutations = new MutationObserver(invalidate);
  mutations.observe(document.body, { childList: true, subtree: true });
  addEventListener('scroll', enqueue, { passive: true }); addEventListener('resize', invalidate); addEventListener('pageshow', invalidate);
  document.addEventListener('load', invalidate, true); document.addEventListener('visibilitychange', enqueue);
  motion.addEventListener('change', invalidate); connection?.addEventListener('change', invalidate);
  void document.fonts?.ready.then(() => { if (!stopped) invalidate(); });
  release = () => {
    stopped = true; cancelAnimationFrame(frame); resize?.disconnect(); mutations.disconnect();
    removeEventListener('scroll', enqueue); removeEventListener('resize', invalidate); removeEventListener('pageshow', invalidate);
    document.removeEventListener('load', invalidate, true); document.removeEventListener('visibilitychange', enqueue);
    motion.removeEventListener('change', invalidate); connection?.removeEventListener('change', invalidate);
    schedule = refresh = release = undefined;
  };
}
export function observeScrollScene(element: HTMLElement, update: (position: ScenePosition) => void, saveData = false) {
  const item: Subscription = { element, update, saveData, active: false, top: 0, x: 0, width: 0, height: 0, stageHeight: 0 };
  subscriptions.add(item);
  if (!schedule) start();
  // Element resizing can move later chapters without a window resize.
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => refresh?.());
  observer?.observe(element); refresh?.();
  return () => { observer?.disconnect(); subscriptions.delete(item); if (!subscriptions.size) release?.(); };
}
