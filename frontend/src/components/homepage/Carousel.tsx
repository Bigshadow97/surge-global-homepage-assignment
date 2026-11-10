'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './interactions.module.css';
import { observeScrollScene } from '@/lib/observe-scroll-scene';

export function Carousel({ slides, thumbnails, names, previousLabel, nextLabel, label, compact = false }: {
  slides: ReactNode[]; thumbnails: ReactNode[]; names: string[];
  previousLabel: string; nextLabel: string; label: string; compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const controls = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    return observeScrollScene(element, ({ active, visible, progress }) => {
      const selected = Math.round(progress * (slides.length - 1));
      if (active && visible && selected !== activeIndex.current) { activeIndex.current = selected; setActive(selected); }
    });
  }, [slides.length]);
  if (!slides.length) return null;
  const change = (value: number) => {
    const selected = Math.max(0, Math.min(slides.length - 1, value));
    if (selected !== activeIndex.current) { activeIndex.current = selected; setActive(selected); }
    if (scene.current && slides.length > 1 && matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)').matches) {
      const rect = scene.current.getBoundingClientRect();
      const previous = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      const height = scene.current.firstElementChild?.clientHeight || innerHeight;
      scrollTo({ top: scrollY + rect.top + selected / (slides.length - 1) * (rect.height - height), behavior: 'instant' });
      document.documentElement.style.scrollBehavior = previous;
    }
  };
  return <div ref={scene} className={`${styles.carousel} ${styles.scrollScene} ${compact ? styles.featureCarousel : ''}`} style={{ '--slide-count': slides.length } as React.CSSProperties} role="region" aria-roledescription="carousel" aria-label={label} tabIndex={0}
    onTouchStart={event => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
    onTouchEnd={event => {
      const start = touch.current; touch.current = null;
      if (!start || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - start.x, dy = event.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.25) change(active + (dx < 0 ? 1 : -1));
    }}
    onTouchCancel={() => { touch.current = null; }}
    onKeyDown={event => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); change(active - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); change(active + 1); }
    }}>
    <div className={styles.sceneViewport}>
    {slides.map((slide, index) => <div key={index} data-active={index === active} aria-hidden={index !== active} inert={index !== active} className={styles.slide}>{slide}</div>)}
    {slides.length > 1 && <>
      <div className={`${styles.carouselControls} ${compact ? styles.compactControls : ''}`} ref={controls}>
        <button type="button" aria-label={previousLabel} disabled={active === 0} onClick={() => change(active - 1)}>←</button>
        <span aria-live="polite" aria-atomic="true">{active + 1} / {slides.length}</span>
        <button type="button" aria-label={nextLabel} disabled={active === slides.length - 1} onClick={() => change(active + 1)}>→</button>
      </div>
      <div className={styles.progress}>{slides.map((_, index) => <button key={index} type="button"
        aria-label={names[index]} aria-current={active === index ? 'true' : undefined}
        onClick={() => change(index)} />)}</div>
      {!compact && <div className={styles.thumbnails}>{thumbnails.map((thumbnail, index) => <button key={index} type="button"
        aria-label={names[index]} aria-current={active === index ? 'true' : undefined} onClick={() => change(index)}>{thumbnail}</button>)}</div>}
    </>}
    </div>
  </div>;
}
