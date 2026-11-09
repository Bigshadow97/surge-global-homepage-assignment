'use client';

import styles from './page.module.css';

export default function PageError({ reset }: { reset: () => void }) {
  return <main className={styles.main}>
    <h1>Content is currently unavailable</h1>
    <p role="alert">Please try again later.</p>
    <button type="button" onClick={reset}>Try again</button>
  </main>;
}
