const image = { populate: { desktop: true, mobile: true } };
const card = { populate: { image, secondaryImage: image, link: true } };

// An explicit allowlist keeps the public read bounded and includes nested media.
export const homepagePopulate = {
  brand: { populate: { logo: true, mark: true } },
  navigation: { populate: { links: true } },
  product: { populate: { image } },
  hero: { populate: { image, link: true } },
  specifications: { populate: { image, groups: { populate: { items: true } } } },
  audiences: { populate: { image, groups: card } },
  features: { populate: { items: { populate: { image, thumbnail: true } } } },
  box: { populate: { items: card } },
  details: card,
  gallery: { populate: { items: { populate: { image, thumbnail: true } } } },
  notification: true,
  footer: { populate: { credits: true, contributors: true } },
  seo: { populate: { socialImage: true } },
};
