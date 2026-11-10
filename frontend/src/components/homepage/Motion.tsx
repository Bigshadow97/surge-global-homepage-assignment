'use client';

import { useEffect, useRef, useState } from 'react';

export function ScrollReveals() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.visible = 'true'; observer.unobserve(entry.target); }
      });
    }, { threshold: 0.08 });
    const watched = new WeakSet<Element>();
    function register() {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => {
        if (watched.has(element)) return;
        watched.add(element);
        // An already-viewed heading must not disappear after hydration/preferences.
        if (motion.matches || element.getBoundingClientRect().top < innerHeight) element.dataset.visible = 'true';
        else observer.observe(element);
      });
    }
    function preference() {
      if (motion.matches) { delete root.dataset.motion; document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => { element.dataset.visible = 'true'; }); }
      else root.dataset.motion = 'on';
      register();
    }
    const additions = new MutationObserver(register);
    additions.observe(document.body, { childList: true, subtree: true });
    preference(); motion.addEventListener('change', preference);
    return () => { observer.disconnect(); additions.disconnect(); motion.removeEventListener('change', preference); delete root.dataset.motion; };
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
