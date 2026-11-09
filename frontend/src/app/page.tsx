import type { Metadata } from 'next';
import { HomepageView } from '@/components/homepage/HomepageView';
import { getHomepage } from '@/lib/homepage';
import { absoluteHttpUrl, mediaUrl } from '@/lib/urls';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const result = await getHomepage();
  if (result.kind !== 'ready') return { title: 'Homepage unavailable', robots: { index: false, follow: false } };
  const { seo } = result.data;
  const socialImage = mediaUrl(seo.socialImage);
  return {
    title: seo.title,
    description: seo.description || undefined,
    alternates: { canonical: absoluteHttpUrl(seo.canonicalUrl) },
    openGraph: {
      title: seo.socialTitle || seo.title,
      description: seo.socialDescription || seo.description || undefined,
      images: socialImage ? [{ url: socialImage, alt: seo.socialImage?.alternativeText || '' }] : [],
    },
    robots: { index: false, follow: false },
  };
}

export default async function Page() {
  const result = await getHomepage();
  if (result.kind !== 'ready') return <main className={styles.main}>
    <h1>Content is currently unavailable</h1>
    <p>Please try again later.</p>
  </main>;
  return <HomepageView page={result.data} />;
}
