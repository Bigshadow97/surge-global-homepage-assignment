'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import styles from './interactions.module.css';

/** A small anchored dialog: native focus containment, Escape and focus restoration. */
export function ContributorPopover({ label, closeLabel, children }: { label: string; closeLabel: string; children: ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    dialog.current?.close(); setOpen(false); trigger.current?.focus();
  }
  function show() {
    const panel = dialog.current, button = trigger.current;
    if (!panel || !button) return;
    panel.showModal();
    const rect = button.getBoundingClientRect(), height = panel.getBoundingClientRect().height;
    const width = panel.getBoundingClientRect().width;
    panel.style.left = `${Math.max(12, Math.min(innerWidth - width - 12, rect.left + rect.width / 2 - width / 2))}px`;
    panel.style.top = `${Math.max(12, Math.min(innerHeight - height - 12, rect.top - height - 12))}px`;
    setOpen(true);
  }
  return <>
    <button ref={trigger} type="button" className={styles.contributorTrigger} aria-haspopup="dialog"
      aria-expanded={open} aria-controls={id} onClick={show}>{label}</button>
    <dialog ref={dialog} id={id} className={styles.contributors} aria-label={label}
      onCancel={event => { event.preventDefault(); close(); }} onClose={() => setOpen(false)}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.target === event.currentTarget && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) close();
      }}>
      <button type="button" autoFocus className={styles.contributorClose} aria-label={closeLabel} onClick={close}>×</button>
      <ul>{children}</ul>
    </dialog>
  </>;
}
