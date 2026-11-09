export type Media = {
  id: number;
  url: string;
  alternativeText?: string | null;
  width?: number;
  height?: number;
};
export type ResponsiveImage = {
  desktop?: Media | null;
  mobile?: Media | null;
  alt?: string | null;
  decorative?: boolean;
};
export type CmsLink = { id: number; label: string; href: string; accessibleLabel?: string; newTab?: boolean };
export type Card = { id: number; title: string; body?: string; image?: ResponsiveImage; secondaryImage?: ResponsiveImage; link?: CmsLink };
export type Homepage = {
  documentId: string;
  publishedAt: string;
  brand: { name: string; logo?: Media; mark?: Media };
  navigation: { label: string; menuLabel: string; closeLabel: string; links: CmsLink[] };
  product: { name: string; price: string | number; currency: string; orderLabel: string; image?: ResponsiveImage };
  hero: { title: string; eyebrow?: string; image?: ResponsiveImage; link?: CmsLink };
  specifications?: {
    anchorId: string; eyebrow?: string; title: string; image?: ResponsiveImage;
    groups: { id: number; title: string; items: { id: number; text: string }[] }[];
  };
  statement?: string;
  audiences?: { anchorId: string; label: string; introduction?: string; groups: Card[]; image?: ResponsiveImage };
  features?: {
    anchorId: string; title: string; previousLabel?: string; nextLabel?: string;
    items: { id: number; title: string; subtitle?: string; body?: string; image?: ResponsiveImage; thumbnail?: Media }[];
  };
  box?: { anchorId: string; eyebrow?: string; title: string; description?: string; statement?: string; items: Card[] };
  details?: Card[];
  gallery?: {
    anchorId: string; title?: string; previousLabel?: string; nextLabel?: string;
    items: { id: number; name: string; caption?: string; image?: ResponsiveImage; thumbnail?: Media; backgroundColor?: string }[];
  };
  notification: {
    anchorId: string; title: string; description?: string; emailLabel: string; emailPlaceholder?: string;
    submitLabel: string; pendingLabel: string; requiredMessage: string; invalidMessage: string;
    successMessage: string; errorMessage: string; closeLabel: string;
  };
  footer: {
    statement: string; navigationLabel: string; yearLabel?: string; year?: number;
    copyright?: string; builtBy?: string; credits?: CmsLink[]; contributors?: CmsLink[];
  };
  seo: { title: string; description?: string; canonicalUrl?: string; socialTitle?: string; socialDescription?: string; socialImage?: Media };
};
