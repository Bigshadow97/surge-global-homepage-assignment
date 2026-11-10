import type { Schema, Struct } from '@strapi/strapi';

export interface ContentCard extends Struct.ComponentSchema {
  collectionName: 'components_content_card';
  info: {
    displayName: 'Content card';
  };
  attributes: {
    body: Schema.Attribute.Text;
    image: Schema.Attribute.Component<'shared.image', false>;
    link: Schema.Attribute.Component<'shared.link', false>;
    secondaryImage: Schema.Attribute.Component<'shared.image', false>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    video: Schema.Attribute.Component<'shared.product-video', false>;
  };
}

export interface ContentFeature extends Struct.ComponentSchema {
  collectionName: 'components_content_feature';
  info: {
    displayName: 'Feature panel';
  };
  attributes: {
    body: Schema.Attribute.Text;
    image: Schema.Attribute.Component<'shared.image', false>;
    subtitle: Schema.Attribute.String;
    thumbnail: Schema.Attribute.Media<'images'>;
    title: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

export interface ContentGalleryItem extends Struct.ComponentSchema {
  collectionName: 'components_content_gallery_item';
  info: {
    displayName: 'Gallery item';
  };
  attributes: {
    backgroundColor: Schema.Attribute.String;
    caption: Schema.Attribute.Text;
    image: Schema.Attribute.Component<'shared.image', false>;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    thumbnail: Schema.Attribute.Media<'images'>;
  };
}

export interface ContentProduct extends Struct.ComponentSchema {
  collectionName: 'components_content_product';
  info: {
    displayName: 'Product and price';
  };
  attributes: {
    currency: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 3;
        minLength: 3;
      }>;
    image: Schema.Attribute.Component<'shared.image', false>;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    orderLabel: Schema.Attribute.String & Schema.Attribute.Required;
    price: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
  };
}

export interface ContentSpecificationGroup extends Struct.ComponentSchema {
  collectionName: 'components_content_specification_group';
  info: {
    displayName: 'Specification group';
  };
  attributes: {
    items: Schema.Attribute.Component<'content.text-item', true> &
      Schema.Attribute.Required;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ContentTextItem extends Struct.ComponentSchema {
  collectionName: 'components_content_text_item';
  info: {
    displayName: 'Text item';
  };
  attributes: {
    text: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

export interface LayoutFooter extends Struct.ComponentSchema {
  collectionName: 'components_layout_footer';
  info: {
    displayName: 'Footer';
  };
  attributes: {
    builtBy: Schema.Attribute.String;
    contributors: Schema.Attribute.Component<'shared.link', true>;
    contributorsCloseLabel: Schema.Attribute.String;
    contributorsLabel: Schema.Attribute.String;
    copyright: Schema.Attribute.String;
    credits: Schema.Attribute.Component<'shared.link', true>;
    navigationLabel: Schema.Attribute.String & Schema.Attribute.Required;
    statement: Schema.Attribute.Text & Schema.Attribute.Required;
    year: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 9999;
          min: 2000;
        },
        number
      >;
    yearLabel: Schema.Attribute.String;
  };
}

export interface LayoutNavigation extends Struct.ComponentSchema {
  collectionName: 'components_layout_navigation';
  info: {
    displayName: 'Navigation';
  };
  attributes: {
    closeLabel: Schema.Attribute.String & Schema.Attribute.Required;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    links: Schema.Attribute.Component<'shared.link', true> &
      Schema.Attribute.Required;
    menuLabel: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsAudiences extends Struct.ComponentSchema {
  collectionName: 'components_sections_audiences';
  info: {
    displayName: 'Audience section';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    groups: Schema.Attribute.Component<'content.card', true> &
      Schema.Attribute.Required;
    image: Schema.Attribute.Component<'shared.image', false>;
    introduction: Schema.Attribute.Text;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    video: Schema.Attribute.Component<'shared.product-video', false>;
  };
}

export interface SectionsBox extends Struct.ComponentSchema {
  collectionName: 'components_sections_box';
  info: {
    displayName: 'Inside the box';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    description: Schema.Attribute.Text;
    eyebrow: Schema.Attribute.String;
    items: Schema.Attribute.Component<'content.card', true> &
      Schema.Attribute.Required;
    statement: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsFeatures extends Struct.ComponentSchema {
  collectionName: 'components_sections_features';
  info: {
    displayName: 'Feature section';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    items: Schema.Attribute.Component<'content.feature', true> &
      Schema.Attribute.Required;
    nextLabel: Schema.Attribute.String;
    previousLabel: Schema.Attribute.String;
    title: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

export interface SectionsGallery extends Struct.ComponentSchema {
  collectionName: 'components_sections_gallery';
  info: {
    displayName: 'Product gallery';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    items: Schema.Attribute.Component<'content.gallery-item', true> &
      Schema.Attribute.Required;
    nextLabel: Schema.Attribute.String;
    previousLabel: Schema.Attribute.String;
    title: Schema.Attribute.String;
  };
}

export interface SectionsHero extends Struct.ComponentSchema {
  collectionName: 'components_sections_hero';
  info: {
    description: 'Optional animationFrames: select 75 WebP files named 000.webp through 074.webp (under 2 MiB total). Empty uses the existing reference sequence.';
    displayName: 'Hero';
  };
  attributes: {
    animationFrames: Schema.Attribute.Media<'images', true>;
    eyebrow: Schema.Attribute.String;
    image: Schema.Attribute.Component<'shared.image', false>;
    link: Schema.Attribute.Component<'shared.link', false>;
    title: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

export interface SectionsNotification extends Struct.ComponentSchema {
  collectionName: 'components_sections_notification';
  info: {
    displayName: 'Notification form content';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    closeLabel: Schema.Attribute.String & Schema.Attribute.Required;
    description: Schema.Attribute.Text;
    emailLabel: Schema.Attribute.String & Schema.Attribute.Required;
    emailPlaceholder: Schema.Attribute.String;
    errorMessage: Schema.Attribute.String & Schema.Attribute.Required;
    invalidMessage: Schema.Attribute.String & Schema.Attribute.Required;
    pendingLabel: Schema.Attribute.String & Schema.Attribute.Required;
    requiredMessage: Schema.Attribute.String & Schema.Attribute.Required;
    submitLabel: Schema.Attribute.String & Schema.Attribute.Required;
    successMessage: Schema.Attribute.String & Schema.Attribute.Required;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsSpecifications extends Struct.ComponentSchema {
  collectionName: 'components_sections_specifications';
  info: {
    displayName: 'Specifications';
  };
  attributes: {
    anchorId: Schema.Attribute.String & Schema.Attribute.Required;
    eyebrow: Schema.Attribute.String;
    groups: Schema.Attribute.Component<'content.specification-group', true> &
      Schema.Attribute.Required;
    image: Schema.Attribute.Component<'shared.image', false>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedBrand extends Struct.ComponentSchema {
  collectionName: 'components_shared_brand';
  info: {
    displayName: 'Brand';
  };
  attributes: {
    logo: Schema.Attribute.Media<'images'>;
    mark: Schema.Attribute.Media<'images'>;
    name: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedImage extends Struct.ComponentSchema {
  collectionName: 'components_shared_image';
  info: {
    displayName: 'Responsive image';
  };
  attributes: {
    alt: Schema.Attribute.String;
    decorative: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    desktop: Schema.Attribute.Media<'images'>;
    mobile: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_link';
  info: {
    displayName: 'Link';
  };
  attributes: {
    accessibleLabel: Schema.Attribute.String;
    href: Schema.Attribute.String & Schema.Attribute.Required;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    newTab: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
  };
}

export interface SharedProductVideo extends Struct.ComponentSchema {
  collectionName: 'components_shared_product_videos';
  info: {
    description: 'Optional override. Disable to show only the CMS image; assign a video to replace legacy footage.';
    displayName: 'Product video';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    file: Schema.Attribute.Media<'videos'>;
    loop: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    pauseLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Pause product animation'>;
    playLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Play product animation'>;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seo';
  info: {
    displayName: 'SEO';
  };
  attributes: {
    canonicalUrl: Schema.Attribute.String;
    description: Schema.Attribute.Text;
    socialDescription: Schema.Attribute.Text;
    socialImage: Schema.Attribute.Media<'images'>;
    socialTitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'content.card': ContentCard;
      'content.feature': ContentFeature;
      'content.gallery-item': ContentGalleryItem;
      'content.product': ContentProduct;
      'content.specification-group': ContentSpecificationGroup;
      'content.text-item': ContentTextItem;
      'layout.footer': LayoutFooter;
      'layout.navigation': LayoutNavigation;
      'sections.audiences': SectionsAudiences;
      'sections.box': SectionsBox;
      'sections.features': SectionsFeatures;
      'sections.gallery': SectionsGallery;
      'sections.hero': SectionsHero;
      'sections.notification': SectionsNotification;
      'sections.specifications': SectionsSpecifications;
      'shared.brand': SharedBrand;
      'shared.image': SharedImage;
      'shared.link': SharedLink;
      'shared.product-video': SharedProductVideo;
      'shared.seo': SharedSeo;
    }
  }
}
