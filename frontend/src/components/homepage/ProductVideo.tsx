'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './homepage.module.css';

/** Decorative product footage: no fetch/playback until visible; CMS still fallback. */
export function ProductVideo({ children, src, loop = false, className = '', playLabel = 'Play product animation', pauseLabel = 'Pause product animation' }: {
  children: ReactNode; src?: string; loop?: boolean; className?: string; playLabel?: string; pauseLabel?: string;
}) {
  const root = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const surface = video.current, element = root.current;
    if (!element) return;
    if (!surface || !src) {
      delete element.dataset.videoReady; delete element.dataset.videoBlocked;
      return;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false, disposed = false;
    function sync() {
      if (reduced.matches || connection?.saveData) {
        surface!.pause(); delete element!.dataset.videoReady; delete element!.dataset.videoBlocked;
        if (surface!.hasAttribute('src')) { surface!.removeAttribute('src'); surface!.load(); }
        return;
      }
      if (!visible || paused || document.hidden) { surface!.pause(); return; }
      if (!surface!.getAttribute('src')) surface!.src = src!;
      // If autoplay is blocked, retain the poster/first frame and expose Play.
      void surface!.play().catch((error: unknown) => {
        if (disposed || (error instanceof DOMException && error.name === 'AbortError')) return;
        if (visible && !reduced.matches && !document.hidden) { element!.dataset.videoBlocked = 'true'; setPaused(true); }
      });
    }
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: .15 });
    observer.observe(element); reduced.addEventListener('change', sync); document.addEventListener('visibilitychange', sync);
    return () => { disposed = true; observer.disconnect(); reduced.removeEventListener('change', sync); document.removeEventListener('visibilitychange', sync); surface.pause(); };
  }, [src, paused]);
  return <div ref={root} className={`${styles.productVideo} ${className}`}>
    {children}{src && <video key={src} ref={video} muted playsInline loop={loop} preload="none" aria-hidden="true" onLoadStart={() => { if (root.current) delete root.current.dataset.videoReady; }} onLoadedData={() => {
      if (root.current && video.current?.hasAttribute('src') && !matchMedia('(prefers-reduced-motion: reduce)').matches) root.current.dataset.videoReady = 'true';
    }} onError={() => { if (root.current) delete root.current.dataset.videoReady; }} />}
    {src && (loop || paused) && <button type="button" className={styles.videoControl} onClick={() => {
      if (!paused) { video.current?.pause(); setPaused(true); }
      else void video.current?.play().then(() => { if (root.current) delete root.current.dataset.videoBlocked; setPaused(false); }).catch(() => {});
    }} aria-label={paused ? playLabel : pauseLabel}>{paused ? '▶' : 'Ⅱ'}</button>}
  </div>;
}
