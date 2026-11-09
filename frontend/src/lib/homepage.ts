import 'server-only';
import { cache } from 'react';
import { CmsRequestError, getPublishedContent } from './strapi';
import type { Homepage } from './homepage-types';

type Result = { kind: 'ready'; data: Homepage } | { kind: 'empty' | 'unavailable' };

// React cache deduplicates metadata/page reads within one request, not across requests.
export const getHomepage = cache(async (): Promise<Result> => {
  try {
    const { data } = await getPublishedContent<{ data: Homepage | null }>('homepage');
    if (!data) return { kind: 'empty' };
    if (
      !data.publishedAt || typeof data.hero?.title !== 'string' ||
      typeof data.brand?.name !== 'string' || typeof data.seo?.title !== 'string' ||
      !data.navigation || !Array.isArray(data.navigation.links) ||
      !data.product || !data.notification || !data.footer
    ) return { kind: 'unavailable' };
    return { kind: 'ready', data };
  } catch (error) {
    return { kind: error instanceof CmsRequestError && error.status === 404 ? 'empty' : 'unavailable' };
  }
});
