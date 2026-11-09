'use client';

import { useEffect, useRef, useState } from 'react';

export function ScrollReveals() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.visible = 'true'; observer.unobserve(entry.target); }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
    root.dataset.motion = 'on';
    return () => { observer.disconnect(); delete root.dataset.motion; };
  }, []);
  return null;
}

export function ScrambleText({ text }: { text: string }) {
  const [display, setDisplay] = useState(text);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  function animate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (timer.current) clearInterval(timer.current);
    let frame = 0;
    timer.current = setInterval(() => {
      frame += 1;
      setDisplay(text.split('').map((letter, i) => i < frame * text.length / 8 || /\s/.test(letter) ? letter : 'abcdefghijklmnopqrstuvwxyz'[(i + frame * 7) % 26]).join(''));
      if (frame >= 8 && timer.current) { clearInterval(timer.current); setDisplay(text); }
    }, 30);
  }
  return <span onMouseEnter={animate} onMouseLeave={() => { if (timer.current) clearInterval(timer.current); setDisplay(text); }}>
    <span aria-hidden="true">{display}</span><span className="sr-only">{text}</span>
  </span>;
}
