'use client';

import { useId, useRef, useState } from 'react';
import type { Homepage } from '@/lib/homepage-types';
import { normalizeEmail, validEmail } from '@/lib/email';
import styles from './interactions.module.css';

export function NotificationForm({ copy }: { copy: Homepage['notification'] }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const key = useRef('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || success) return;
    const normalized = normalizeEmail(email);
    if (!normalized) { setError(copy.requiredMessage); return; }
    if (!validEmail(normalized)) { setError(copy.invalidMessage); return; }
    busy.current = true; setPending(true); setError('');
    key.current ||= crypto.randomUUID();
    const website = new FormData(event.currentTarget).get('website');
    try {
      const response = await fetch('/api/notifications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, idempotencyKey: key.current, website }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) { setError(response.status === 400 ? copy.invalidMessage : copy.errorMessage); return; }
      setSuccess(true);
    } catch { setError(copy.errorMessage); }
    finally { busy.current = false; setPending(false); }
  }

  return <>
    <h2 id="notification-title" className={styles.modalTitle}>{copy.title}</h2>
    {success ? <p className={styles.success} role="status">{copy.successMessage}</p> : <>
      {copy.description && <p className={styles.description}>{copy.description}</p>}
      <form onSubmit={submit} noValidate className={styles.form} aria-busy={pending}>
        <label className={styles.srOnly} htmlFor={id}>{copy.emailLabel}</label>
        <input id={id} name="email" type="email" autoComplete="email" inputMode="email" maxLength={254}
          required disabled={pending} value={email} placeholder={copy.emailPlaceholder || copy.emailLabel}
          onChange={event => { if (normalizeEmail(event.target.value) !== normalizeEmail(email)) key.current = ''; setEmail(event.target.value); setError(''); }}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
        <div className={styles.honeypot} aria-hidden="true">
          <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-label="website" />
        </div>
        {error && <p id={`${id}-error`} className={styles.error} role="alert">{error}</p>}
        <button className={styles.submit} disabled={pending} type="submit">{pending ? copy.pendingLabel : copy.submitLabel}<span aria-hidden="true"> ·</span></button>
      </form>
    </>}
  </>;
}
