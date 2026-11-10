'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './interactions.module.css';

const OrderContext = createContext<(trigger: HTMLElement) => void>(() => {});

export function Interactions({ children, form, closeLabel, anchorId }: {
  children: ReactNode; form: ReactNode; closeLabel: string; anchorId: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.showModal();
    dialog.current?.querySelector('input')?.focus();
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  useEffect(() => {
    const syncHash = () => { if (window.location.hash === `#${anchorId}`) setOpen(true); };
    const initial = requestAnimationFrame(syncHash);
    window.addEventListener('hashchange', syncHash);
    return () => { cancelAnimationFrame(initial); window.removeEventListener('hashchange', syncHash); };
  }, [anchorId]);
  function close() {
    dialog.current?.close(); setOpen(false);
    const target = trigger.current?.getClientRects().length ? trigger.current : document.querySelector<HTMLElement>('[data-menu-trigger]');
    target?.focus();
  }
  return <OrderContext.Provider value={element => { trigger.current = element; setOpen(true); }}>
    {children}
    <dialog id={anchorId} ref={dialog} className={styles.modal} aria-labelledby="notification-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.modalPanel}>
        {form}
        <button type="button" className={styles.close} onClick={close}>{closeLabel}</button>
      </div>
    </dialog>
  </OrderContext.Provider>;
}

export function OrderTrigger({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const open = useContext(OrderContext);
  return <button type="button" className={className} aria-label={label} data-order-trigger onClick={event => open(event.currentTarget)}>{children}</button>;
}

export function MobileNavigation({ brand, mark, label, closeLabel, children }: {
  brand: string; mark?: ReactNode; label: string; closeLabel: string; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; dialog.current?.showModal();
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  function close() { dialog.current?.close(); setOpen(false); button.current?.focus(); }
  return <div className={styles.mobileNavigation}>
    <button ref={button} type="button" data-menu-trigger className={styles.menuTrigger} aria-label={label}
      aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(true)}><span className={styles.dots} aria-hidden="true" /></button>
    <dialog ref={dialog} id="mobile-navigation" className={styles.menuDialog} aria-label={label}
      onCancel={event => { event.preventDefault(); close(); }}>
      <div className={styles.menuHeader}><span>{brand}</span><button type="button" onClick={close} aria-label={closeLabel}>×</button><span aria-hidden="true" className={styles.mark}>{mark}</span></div>
      <div onClickCapture={event => {
        if ((event.target as HTMLElement).closest('a, [data-order-trigger]')) close();
      }}>{children}</div>
    </dialog>
  </div>;
}
