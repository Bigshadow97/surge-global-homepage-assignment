import type { CmsLink as LinkData } from '@/lib/homepage-types';
import { safeHref } from '@/lib/urls';
import { ScrambleText } from './Motion';

export function CmsLink({ link, className, animate = false }: { link: LinkData; className?: string; animate?: boolean }) {
  const href = safeHref(link.href);
  if (!href) return <span className={className}>{link.label}</span>;
  return <a className={className} href={href} aria-label={link.accessibleLabel || undefined}
    target={link.newTab ? '_blank' : undefined} rel={link.newTab ? 'noopener noreferrer' : undefined}>{animate ? <ScrambleText text={link.label} /> : link.label}</a>;
}
