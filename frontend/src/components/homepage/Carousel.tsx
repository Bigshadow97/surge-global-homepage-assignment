'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './interactions.module.css';

export function Carousel({ slides, thumbnails, names, previousLabel, nextLabel, label, compact = false }: {
  slides: ReactNode[]; thumbnails: ReactNode[]; names: string[];
  previousLabel: string; nextLabel: string; label: string; compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const controls = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const motion = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    function update() {
      frame = 0;
      if (!motion.matches || !scene.current) return;
      const rect = scene.current.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
      setActive(Math.round(progress * (slides.length - 1)));
    }
    function scroll() { if (!frame) frame = requestAnimationFrame(update); }
    update(); addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll); motion.addEventListener('change', scroll);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', scroll); removeEventListener('resize', scroll); motion.removeEventListener('change', scroll); };
  }, [slides.length]);
  if (!slides.length) return null;
  const change = (value: number) => {
    const selected = Math.max(0, Math.min(slides.length - 1, value));
    setActive(selected);
    if (scene.current && slides.length > 1 && matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)').matches) {
      const rect = scene.current.getBoundingClientRect();
      const previous = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      scrollTo({ top: scrollY + rect.top + selected / (slides.length - 1) * (rect.height - innerHeight), behavior: 'instant' });
      document.documentElement.style.scrollBehavior = previous;
    }
  };
  return <div ref={scene} className={`${styles.carousel} ${styles.scrollScene}`} style={{ '--slide-count': slides.length } as React.CSSProperties} role="region" aria-label={label}
    onKeyDown={event => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); change(active - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); change(active + 1); }
    }}>
    <div className={styles.sceneViewport}>
    {slides.map((slide, index) => <div key={index} hidden={index !== active} className={styles.slide}>{slide}</div>)}
    {slides.length > 1 && <>
      <div className={`${styles.carouselControls} ${compact ? styles.compactControls : ''}`} ref={controls}>
        <button type="button" aria-label={previousLabel} disabled={active === 0} onClick={() => change(active - 1)}>←</button>
        <span aria-live="polite" aria-atomic="true">{active + 1} / {slides.length}</span>
        <button type="button" aria-label={nextLabel} disabled={active === slides.length - 1} onClick={() => change(active + 1)}>→</button>
      </div>
      <div className={styles.progress}>{slides.map((_, index) => <button key={index} type="button"
        aria-label={names[index]} aria-current={active === index ? 'true' : undefined}
        onClick={() => change(index)} />)}</div>
      <div className={styles.thumbnails}>{thumbnails.map((thumbnail, index) => <button key={index} type="button"
        aria-label={names[index]} aria-current={active === index ? 'true' : undefined} onClick={() => change(index)}>{thumbnail}</button>)}</div>
    </>}
    </div>
  </div>;
}
