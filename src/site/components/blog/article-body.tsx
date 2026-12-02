import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

import type { RichTextCardKind, RichTextDoc } from '@/core/content/rich-text';
import { RichText, type RichTextComponents } from '@/core/content/rich-text-render';
import { localizeHref } from '@/core/i18n/href';

import { SiteImage } from '../ui/site-image';

async function InternalLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={await localizeHref(href)}>{children}</Link>;
}

async function CardLink({
  href,
  kindLabel,
  title,
  thumb,
}: {
  href: string;
  kindLabel: string;
  title: string;
  thumb: { src: string; width: number; height: number } | null;
}) {
  return (
    <Link className="ar-ref" href={await localizeHref(href)}>
      {thumb ? (
        <span className="ar-ref__thumb">
          <Image src={thumb.src} alt="" width={thumb.width} height={thumb.height} />
        </span>
      ) : null}
      <span className="ar-ref__body">
        <span className="ar-ref__kind">{kindLabel}</span>
        <span className="ar-ref__title">{title}</span>
      </span>
      <span className="ar-ref__go" aria-hidden="true" />
    </Link>
  );
}

/** Small label of a card by what it leads to. */
const CARD_KIND_LABEL: Record<RichTextCardKind, string> = {
  service: 'Service',
  platform: 'Platform',
  industry: 'Industry',
  page: 'Page',
};

const components: RichTextComponents = {
  paragraph: ({ children }) => <p>{children}</p>,
  heading: ({ level, id, children }) =>
    level === 2 ? (
      <h2 id={id}>{children}</h2>
    ) : level === 3 ? (
      <h3 id={id}>{children}</h3>
    ) : (
      <h4 id={id}>{children}</h4>
    ),
  link: ({ href, external, children }) =>
    external ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <InternalLink href={href}>{children}</InternalLink>
    ),
  image: ({ image, caption }) =>
    image ? (
      <figure className="ar-fig">
        <SiteImage image={image} sizes="(min-width: 1180px) 800px, 100vw" />
        {caption ? <figcaption>{caption}</figcaption> : null}
      </figure>
    ) : null,
  quote: ({ author, role, logo, children }) => (
    <blockquote className="ar-quote">
      <span className="ar-quote__mark" aria-hidden="true">
        “
      </span>
      {children}
      {author || role || logo ? (
        <footer className="ar-quote__foot">
          <span className="ar-quote__by">
            {author ? <span className="ar-quote__name">{author}</span> : null}
            {role ? <span className="ar-quote__role">{role}</span> : null}
          </span>
          {logo ? (
            <Image
              className="ar-quote__logo"
              src={logo.src}
              alt={logo.alt}
              width={logo.width}
              height={logo.height}
            />
          ) : null}
        </footer>
      ) : null}
    </blockquote>
  ),
  card: ({ kind, href, title, image }) => (
    <CardLink
      href={href}
      kindLabel={CARD_KIND_LABEL[kind]}
      title={title}
      thumb={image ? { src: image.src, width: image.width, height: image.height } : null}
    />
  ),
};

/** The text of an article: headings with anchors, accent links, pictures, quotes and cards. */
export function ArticleBody({ doc }: { doc: RichTextDoc }) {
  return <RichText doc={doc} components={components} />;
}
