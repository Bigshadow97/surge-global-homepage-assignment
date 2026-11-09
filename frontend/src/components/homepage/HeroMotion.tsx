'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './homepage.module.css';

export function HeroMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    function update() {
      frame = 0;
      const element = root.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const progress = media.matches ? Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight))) : 0;
      element.style.setProperty('--hero-progress', String(progress));
    }
    function scroll() { if (!frame) frame = requestAnimationFrame(update); }
    update(); addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll); media.addEventListener('change', scroll);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', scroll); removeEventListener('resize', scroll); media.removeEventListener('change', scroll); };
  }, []);
  return <section ref={root} className={styles.hero} aria-labelledby="hero-title">
    <div className={styles.heroStage}>{children}<div className={styles.heroWipe} aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map(index => <span key={index} style={{ '--wipe-delay': String(index * .035) } as React.CSSProperties} />)}
    </div></div>
  </section>;
}
