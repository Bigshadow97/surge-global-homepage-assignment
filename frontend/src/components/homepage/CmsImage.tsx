import type { ResponsiveImage } from '@/lib/homepage-types';
import { mediaUrl } from '@/lib/urls';

export function CmsImage({ image, className, eager = false }: {
  image?: ResponsiveImage; className?: string; eager?: boolean;
}) {
  const desktop = mediaUrl(image?.desktop) || mediaUrl(image?.mobile);
  if (!desktop || !image) return null;
  const mobile = mediaUrl(image.mobile);
  return (
    <picture className={className}>
      {mobile && <source media="(max-width: 900px)" srcSet={mobile} />}
      {/* Native images support the CMS's responsive art direction without a remote image proxy. */}
      <img src={desktop} alt={image.decorative ? '' : image.alt || image.desktop?.alternativeText || image.mobile?.alternativeText || ''}
        width={image.desktop?.width} height={image.desktop?.height}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} />
    </picture>
  );
}
