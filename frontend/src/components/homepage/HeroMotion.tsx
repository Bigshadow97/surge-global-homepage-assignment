'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './homepage.module.css';
import { createFrameSequence } from '@/lib/frame-sequence';
import { observeScrollScene } from '@/lib/observe-scroll-scene';

const FRAME_COUNT = 75;
export function HeroMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = root.current, surface = canvas.current;
    const context = surface?.getContext('2d', { alpha: false });
    if (!element || !surface || !context) return;
    const player = createFrameSequence({
      async load(index, signal) {
        const response = await fetch(`/motion/hero/${String(index).padStart(3, '0')}.webp`, { signal });
        if (!response.ok) throw new Error('Frame unavailable');
        const blob = await response.blob();
        if (typeof createImageBitmap === 'function') {
          let image: ImageBitmap;
          try { image = await createImageBitmap(blob, { resizeWidth: Math.min(1920, Math.round(innerWidth * Math.min(devicePixelRatio || 1, 1.5))) }); }
          catch { image = await createImageBitmap(blob); }
          return { image, width: image.width, height: image.height, close: () => image.close() };
        }
        // Image.decode fallback for browsers without ImageBitmap/resize support.
        const url = URL.createObjectURL(blob), image = new Image();
        try { image.src = url; await image.decode(); }
        catch (error) { URL.revokeObjectURL(url); throw error; }
        return { image, width: image.naturalWidth, height: image.naturalHeight, close: () => { URL.revokeObjectURL(url); image.src = ''; } };
      },
      draw(image, index) {
      const scale = Math.max(surface!.width / image.width, surface!.height / image.height) * 1.1;
      context!.drawImage(image.image, (surface!.width - image.width * scale) / 2, (surface!.height - image.height * scale) / 2, image.width * scale, image.height * scale);
      element!.dataset.framesReady = 'true';
      surface!.dataset.frame = String(index); // Actual painted frame, not requested frame.
      delete element!.dataset.frameError;
      },
      onError(index) { element.dataset.frameError = String(index); },
    });
    const stop = observeScrollScene(element, ({ active, visible, progress, rect }) => {
      element.style.setProperty('--hero-progress', String(progress));
      if (!active) { player.pause(); delete element.dataset.framesReady; delete surface.dataset.frame; return; }
      if (!visible) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      const width = Math.round(rect.width * ratio), height = Math.round(element.firstElementChild!.clientHeight * ratio);
      if (surface.width !== width || surface.height !== height) { surface.width = width; surface.height = height; }
      const requested = Math.round(Math.min(1, progress / .78) * (FRAME_COUNT - 1));
      surface.dataset.requestedFrame = String(requested);
      player.request(requested);
    }, true);
    return () => { stop(); player.dispose(); };
  }, []);
  return <section ref={root} className={styles.hero} aria-labelledby="hero-title">
    <div className={styles.heroStage}><div className={styles.heroCanvas} aria-hidden="true"><canvas ref={canvas} /></div>{children}<div className={styles.heroWipe} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => <span key={index} style={{ '--wipe-delay': String(index * .025) } as React.CSSProperties} />)}
    </div></div>
  </section>;
}
