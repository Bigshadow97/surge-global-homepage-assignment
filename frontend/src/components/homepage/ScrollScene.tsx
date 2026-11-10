'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import styles from './homepage.module.css';
import { observeScrollScene } from '@/lib/observe-scroll-scene';

/** CSS owns the timeline; scroll never causes a React render. */
export function ScrollScene({ children, className, stageClassName, id, length = 2.6, darkWipe = false, stripes = false }: {
  children: ReactNode; className?: string; stageClassName?: string; id?: string; length?: number; darkWipe?: boolean; stripes?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const targets = [
      { element: element.querySelector<HTMLElement>('[data-scene-transform]'), min: .48 - 400 / 900, max: .48, previous: -1 },
      { element: element.querySelector<HTMLElement>('[data-dark-wipe]'), min: .72, max: .94, previous: -1 },
      { element: element.querySelector<HTMLElement>('[data-stripe-wipe]'), min: 0, max: 1 / 3, previous: -1 },
    ];
    return observeScrollScene(element, ({ progress }) => {
      for (const target of targets) {
        const value = Math.max(target.min, Math.min(target.max, progress));
        if (target.element && value !== target.previous) { target.previous = value; target.element.style.setProperty('--scene-progress', String(value)); }
      }
    });
  }, []);
  return <section ref={root} id={id} className={`${styles.scrollScene} ${className || ''}`} style={{ '--scene-length': length } as React.CSSProperties}>
    <div className={`${styles.pinnedStage} ${stageClassName || ''}`}>{children}
      {stripes && <div className={styles.stripeWipe} data-stripe-wipe aria-hidden="true">{Array.from({ length: 36 }, (_, index) => <span key={index} />)}</div>}
      {darkWipe && <div className={styles.darkWipe} data-dark-wipe aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <span key={index} style={{ '--wipe-delay': String(Math.abs(5.5 - index) * .018) } as React.CSSProperties} />)}</div>}
    </div>
  </section>;
}
