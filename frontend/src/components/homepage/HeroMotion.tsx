'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './homepage.module.css';
import { createFrameSequence } from '@/lib/frame-sequence';
import { observeScrollScene } from '@/lib/observe-scroll-scene';
import { createFrameDecoder } from '@/lib/frame-decoder';

const FRAME_COUNT = 75;
export function HeroMotion({ children, bundleUrl }: { children: ReactNode; bundleUrl?: string }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = root.current, surface = canvas.current;
    const context = surface?.getContext('2d', { alpha: false });
    if (!element || !surface || !context) return;
    const decoder = createFrameDecoder(bundleUrl);
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const wipeSurface = element.querySelector<HTMLElement>('[data-hero-wipe]');
    let lastRequest = -1, lastWipe = -1, wasVisible = false, enabled = true;
    const player = createFrameSequence({
      load: decoder.load,
      maxBytes: (memory && memory <= 4 ? 32 : 64) * 1024 * 1024,
      schedulePaint(paint) { const frame = requestAnimationFrame(paint); return () => cancelAnimationFrame(frame); },
      draw(image, index) {
      const scale = Math.max(surface!.width / image.width, surface!.height / image.height) * 1.1;
      context!.drawImage(image.image, (surface!.width - image.width * scale) / 2, (surface!.height - image.height * scale) / 2, image.width * scale, image.height * scale);
      if (element!.dataset.framesReady !== 'true') element!.dataset.framesReady = 'true';
      surface!.dataset.frame = String(index); // Actual painted frame, not requested frame.
      delete element!.dataset.frameError;
      },
      onError(index) { element.dataset.frameError = String(index); },
    });
    const stop = observeScrollScene(element, ({ active, visible, progress, rect, stageHeight }) => {
      // This CSS variable only drives the exit wipe, not the raster sequence.
      const wipe = progress < .78 ? 0 : Math.min(.982, progress);
      if (wipe !== lastWipe) { wipeSurface?.style.setProperty('--hero-progress', String(wipe)); lastWipe = wipe; }
      if (!active) {
        if (enabled) { player.pause(); decoder.dispose(); }
        enabled = false; wasVisible = false; lastRequest = -1; delete element.dataset.framesReady; delete surface.dataset.frame; return;
      }
      enabled = true;
      if (!visible) { if (wasVisible) player.pause(); wasVisible = false; lastRequest = -1; return; }
      const ratio = Math.min(devicePixelRatio || 1, 1.5, 1920 / rect.width);
      const width = Math.round(rect.width * ratio), height = Math.round(stageHeight * ratio);
      const resized = surface.width !== width || surface.height !== height;
      if (resized) { surface.width = width; surface.height = height; }
      const requested = Math.round(Math.min(1, progress / .78) * (FRAME_COUNT - 1));
      if (requested !== lastRequest || resized || !wasVisible) {
        surface.dataset.requestedFrame = String(requested); player.request(requested, resized); lastRequest = requested;
      }
      wasVisible = true;
    }, true);
    return () => { stop(); player.dispose(); decoder.dispose(); };
  }, [bundleUrl]);
  return <section ref={root} className={styles.hero} aria-labelledby="hero-title">
    <div className={styles.heroStage}><div className={styles.heroCanvas} aria-hidden="true"><canvas ref={canvas} /></div>{children}<div className={styles.heroWipe} data-hero-wipe aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => <span key={index} style={{ '--wipe-delay': String(index * .025) } as React.CSSProperties} />)}
    </div></div>
  </section>;
}
