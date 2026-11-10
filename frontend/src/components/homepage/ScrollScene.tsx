'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import styles from './homepage.module.css';
import { observeScrollScene } from '@/lib/observe-scroll-scene';

/** CSS owns the timeline; scroll never causes a React render. */
export function ScrollScene({ children, className, stageClassName, id, length = 2.6, darkWipe = false }: {
  children: ReactNode; className?: string; stageClassName?: string; id?: string; length?: number; darkWipe?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    return observeScrollScene(element, ({ progress }) => element.style.setProperty('--scene-progress', String(progress)));
  }, []);
  return <section ref={root} id={id} className={`${styles.scrollScene} ${className || ''}`} style={{ '--scene-length': length } as React.CSSProperties}>
    <div className={`${styles.pinnedStage} ${stageClassName || ''}`}>{children}
      {darkWipe && <div className={styles.darkWipe} aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <span key={index} style={{ '--wipe-delay': String(Math.abs(5.5 - index) * .018) } as React.CSSProperties} />)}</div>}
    </div>
  </section>;
}
