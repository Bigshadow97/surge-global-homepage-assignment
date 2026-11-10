import type { Card, Homepage } from '@/lib/homepage-types';
import { CmsImage } from './CmsImage';
import { CmsLink } from './CmsLink';
import { Interactions, MobileNavigation, OrderTrigger } from './Interactions';
import { NotificationForm } from './NotificationForm';
import { Carousel } from './Carousel';
import { ScrollReveals } from './Motion';
import { HeroMotion } from './HeroMotion';
import { ScrollScene } from './ScrollScene';
import { ProductVideo } from './ProductVideo';
import { ContributorPopover } from './ContributorPopover';
import { heroMediaSource, productVideoSource } from '@/lib/hero-media';
import { legacyBodyVideo } from '@/lib/motion-media';
import styles from './homepage.module.css';

function ContentCard({ card, mediaFirst = true }: { card: Card; mediaFirst?: boolean }) {
  const media = card.video ? <ProductVideo {...productVideoSource(card.video)}><CmsImage image={card.image} /></ProductVideo> : <CmsImage image={card.image} />;
  return <article className={styles.card}>
    {mediaFirst && media}
    <h3>{card.title}</h3>
    {card.body && <p>{card.body}</p>}
    {!mediaFirst && media}
    <CmsImage image={card.secondaryImage} />
    {card.link && <CmsLink link={card.link} />}
  </article>;
}

export function HomepageView({ page }: { page: Homepage }) {
  const price = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: page.product.currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(Number(page.product.price));
  const links = page.navigation.links.map(link => <CmsLink key={link.id} link={link} />);

  const header = <header className={styles.header}>
      <a className={styles.brand} href="#top" aria-label={page.brand.name}>
        {page.brand.logo ? <CmsImage image={{ desktop: page.brand.logo, alt: page.brand.name }} /> : page.brand.name}
      </a>
      <nav className={styles.desktopNav} aria-label={page.navigation.label}>
        {page.navigation.links.map(link => <CmsLink key={link.id} link={link} animate />)}
      </nav>
      <MobileNavigation brand={page.brand.name} mark={<CmsImage image={{ desktop: page.brand.mark, decorative: true }} />} label={page.navigation.menuLabel} closeLabel={page.navigation.closeLabel}>
        <nav className={styles.mobileNavLinks} aria-label={page.navigation.label}>{links}</nav>
        <OrderTrigger className={styles.menuOrderCard}>
          <CmsImage image={page.product.image || page.gallery?.items[2]?.image} />
          <span>{page.product.orderLabel} {page.product.name} · {price}</span>
        </OrderTrigger>
        <div className={styles.menuCredits}><p>{page.footer.copyright}</p><div>{page.footer.credits?.map(link => <CmsLink key={link.id} link={link} />)}{page.footer.builtBy && <span>{page.footer.builtBy}</span>}</div></div>
      </MobileNavigation>
      <OrderTrigger className={styles.orderLink} label={`${page.product.orderLabel} ${page.product.name} ${price}`}>
        <CmsImage image={{ desktop: page.brand.mark, decorative: true }} />
        <span>{page.product.orderLabel} <span className={styles.muted}>{page.product.name}</span> · {price}</span>
      </OrderTrigger>
    </header>;
  return <Interactions form={<NotificationForm copy={page.notification} />} closeLabel={page.notification.closeLabel} anchorId={page.notification.anchorId}>
    <ScrollReveals />
    <main id="top">
      <HeroMotion bundleUrl={heroMediaSource(page.hero.animationFrames)?.bundleUrl}>
        {header}
        <CmsImage className={styles.heroImage} image={page.hero.image} eager />
        <div className={styles.heroCopy}>
          {page.hero.eyebrow && <p>{page.hero.eyebrow}</p>}
          <h1 id="hero-title">{page.hero.title}</h1>
          {page.hero.link && <CmsLink link={page.hero.link} />}
        </div>
      </HeroMotion>
      {page.specifications && <ScrollScene id={page.specifications.anchorId} className={styles.specifications} stageClassName={styles.specStage} darkWipe length={2.8}>
        <h2 className={styles.sectionTitle} data-reveal><span>{page.specifications.eyebrow}</span>{page.specifications.title}</h2>
        <div className={styles.specBody}>
          <CmsImage className={styles.specImage} image={page.specifications.image} />
          <div className={styles.specGrid} data-scene-transform>{page.specifications.groups.map(group => <article key={group.id}>
            <h3>{group.title}</h3>
            <ul>{group.items.map(item => <li key={item.id}>{item.text}<span aria-hidden="true">•</span></li>)}</ul>
          </article>)}</div>
        </div>
      </ScrollScene>}
      {(page.statement || page.audiences) && <section className={styles.audienceSection} id={page.audiences?.anchorId}>
        {page.statement && <p className={styles.statement} data-reveal>{page.statement}</p>}
        {page.audiences && <>
          <div className={styles.audienceLayout}>
            <h2 className={styles.label}>{page.audiences.label}</h2>
            <div>{page.audiences.introduction && <p className={styles.introduction}>{page.audiences.introduction}</p>}
              <div className={styles.audiences}>{page.audiences.groups.map(card => <ContentCard key={card.id} card={card} />)}</div>
            </div>
          </div>
          <ProductVideo {...productVideoSource(page.audiences.video, 'nib')} className={styles.audienceImage}><CmsImage image={page.audiences.image} /></ProductVideo>
        </>}
      </section>}
      {page.features && <section id={page.features.anchorId}>
        <h2 className={`${styles.sectionTitle} ${styles.featuresTitle}`} data-reveal>{page.features.title}</h2>
        <Carousel label={page.features.title} previousLabel={page.features.previousLabel || page.features.title}
          nextLabel={page.features.nextLabel || page.features.title} compact names={page.features.items.map(item => item.title)}
          thumbnails={page.features.items.map(item => <CmsImage key={item.id} image={item.thumbnail ? { desktop: item.thumbnail, decorative: true } : { ...item.image, decorative: true }} />)}
          slides={page.features.items.map(item => <article key={item.id} className={styles.feature}>
          <CmsImage className={styles.featureImage} image={item.image} />
          <h3>{item.title}</h3>
          <div className={styles.featureCopy}>
            {item.subtitle && <h4>{item.subtitle}</h4>}
            {item.body && <p>{item.body}</p>}
          </div>
        </article>)} />
      </section>}
      {page.box && <section id={page.box.anchorId} className={styles.box}>
        <div className={styles.boxHeading}>
        <h2 className={styles.sectionTitle} data-reveal><span>{page.box.eyebrow}</span>{page.box.title}</h2>
        {page.box.description && <p className={styles.boxDescription}>{page.box.description}</p>}
        </div>
        <div className={styles.boxGrid}>{page.box.items.map((card, index) => index === 0
          ? <ScrollScene key={card.id} length={1.8} className={styles.boxReveal} stripes><ContentCard card={card} mediaFirst={false} /></ScrollScene>
          : <ContentCard key={card.id} card={card} mediaFirst={false} />)}</div>
        {page.box.statement && <p className={styles.boxStatement} data-reveal>{page.box.statement}</p>}
      </section>}
      {!!page.details?.length && <section className={styles.details}>
        {page.details.map(card => <article key={card.id} className={styles.detailCard}>
          {card.video || legacyBodyVideo(card.image?.desktop) ? <ProductVideo {...productVideoSource(card.video, legacyBodyVideo(card.image?.desktop) ? 'body' : undefined)}><CmsImage image={card.image} /></ProductVideo> : <CmsImage image={card.image} />}
          <h3>{card.title}</h3>{card.body && <p>{card.body}</p>}{card.link && <CmsLink link={card.link} />}
        </article>)}
      </section>}
      {page.gallery && <section id={page.gallery.anchorId} className={styles.gallery}>
        {page.gallery.title && <h2 className={styles.sectionTitle}>{page.gallery.title}</h2>}
        <Carousel label={page.gallery.title || page.product.name} previousLabel={page.gallery.previousLabel || page.product.name}
          nextLabel={page.gallery.nextLabel || page.product.name} names={page.gallery.items.map(item => item.name)}
          thumbnails={page.gallery.items.map(item => <CmsImage key={item.id} image={item.thumbnail ? { desktop: item.thumbnail, decorative: true } : { ...item.image, decorative: true }} />)}
          slides={page.gallery.items.map(item => <figure key={item.id} className={styles.galleryItem}
          style={item.backgroundColor && /^#[0-9a-f]{6}$/i.test(item.backgroundColor) ? { backgroundColor: item.backgroundColor } : undefined}>
          <CmsImage image={item.image} />
          <figcaption>{(item.caption || item.name).split(/(?<=\.)\s+/).map((line, index) => <span key={index}>{line}</span>)}</figcaption>
        </figure>)} />
      </section>}
    </main>
    <footer className={styles.footer}>
      <p className={styles.footerStatement}>{page.footer.statement}</p>
      <nav aria-label={page.footer.navigationLabel}><h2>{page.footer.navigationLabel}</h2>{links}</nav>
      {page.footer.year && <p>{page.footer.yearLabel && <span className={styles.label}>{page.footer.yearLabel}</span>}{page.footer.year}</p>}
      <div className={styles.credits}>
        {page.footer.copyright && <p>{page.footer.copyright}</p>}
        {page.footer.contributors?.length ? <ContributorPopover label={page.footer.contributorsLabel || page.footer.builtBy || page.brand.name}
          closeLabel={page.footer.contributorsCloseLabel || page.notification.closeLabel}>
          {page.footer.contributors.map(link => <li key={link.id}><CmsLink link={link} /></li>)}
        </ContributorPopover> : page.footer.builtBy && <p>{page.footer.builtBy}</p>}
        {page.footer.credits?.map(link => <CmsLink key={link.id} link={link} />)}
      </div>
    </footer>
  </Interactions>;
}
