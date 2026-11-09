import 'server-only';
import { cmsUrl } from './strapi';
import type { Media } from './homepage-types';

export function safeHref(value?: string): string | undefined {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return undefined;
  if (/^#[a-z][a-z0-9-]*$/i.test(value)) return value;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Invalid editorial links render as text. */ }
  return undefined;
}

export function absoluteHttpUrl(value?: string): string | undefined {
  const safe = safeHref(value);
  return safe && /^https?:\/\//.test(safe) ? safe : undefined;
}

export function mediaUrl(media?: Media | null): string | undefined {
  if (!media?.url) return undefined;
  try {
    const publicOrigin = new URL(process.env.STRAPI_PUBLIC_URL || cmsUrl('/')).origin;
    const url = new URL(media.url, publicOrigin);
    const allowed = new Set([publicOrigin]);
    if (process.env.MEDIA_ORIGIN) allowed.add(new URL(process.env.MEDIA_ORIGIN).origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || !allowed.has(url.origin)) return undefined;
    return url.href;
  } catch { return undefined; }
}
