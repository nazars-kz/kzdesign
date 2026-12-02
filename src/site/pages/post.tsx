/** Article template (/insights/<slug>): head, picture, contents, text, keywords, related articles, contact. */
import { getTranslations } from 'next-intl/server';

import type { CollectionItemViewProps } from '@/core/collections/item-route';
import { getCollectionList } from '@/core/collections/loader';
import { getPageContent } from '@/core/content/loader';
import { richTextHeadings } from '@/core/content/rich-text';

import {
  type BlogAuthor,
  categoryLabel,
  getBlogAuthors,
  getBlogCategories,
  readingMinutes,
  toPostCard,
} from '../blog';
import { ArticleBody } from '../components/blog/article-body';
import { ArticleKeywords } from '../components/blog/article-keywords';
import { ArticleToc } from '../components/blog/article-toc';
import { PostCard } from '../components/blog/post-card';
import { Breadcrumbs } from '../components/breadcrumbs';
import { PreviewNotice } from '../components/preview-notice';
import { ContentLink } from '../components/ui/content-link';
import { Container } from '../components/ui/layout';
import { LinkCta } from '../components/ui/link-cta';
import { SiteImage } from '../components/ui/site-image';
import { Heading } from '../components/ui/typography';
import { Contact } from '../sections/contact';

const RELATED_COUNT = 3;
const TOC_LEVELS = [2] as const;

function formatDate(iso: string | null, locale: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** "About the author" at the end of the article: filled from the author chosen in the article. */
function AuthorBio({ person }: { person: BlogAuthor }) {
  // The name at the start of the text is set in bold, like in the design.
  const named = person.bio.startsWith(person.name);
  return (
    <aside className="ar-bio">
      {person.photo ? (
        <SiteImage image={person.photo} sizes="64px" className="ar-bio__img" />
      ) : null}
      <p>
        {named ? (
          <>
            <strong>{person.name}</strong>
            {person.bio.slice(person.name.length)}
          </>
        ) : (
          person.bio
        )}
      </p>
    </aside>
  );
}

export async function PostView({ item, locale, preview }: CollectionItemViewProps<'insights'>) {
  const [t, page, authors, categories, { items }] = await Promise.all([
    getTranslations('blog'),
    getPageContent('insights', locale),
    getBlogAuthors(locale),
    getBlogCategories(locale),
    getCollectionList('insights', locale),
  ]);
  const categoryName = categoryLabel(categories, item.content.category);
  const { title, category, author, cover, body, keywords } = item.content;
  const person = authors.get(author);
  const minutes = readingMinutes(body);
  const headings = richTextHeadings(body, TOC_LEVELS);
  // Related: the same category first, then the newest of the rest.
  const others = items.filter((other) => other.slug !== item.slug);
  const related = [
    ...others.filter((other) => other.content.category === category),
    ...others.filter((other) => other.content.category !== category),
  ]
    .slice(0, RELATED_COUNT)
    .map((other) => toPostCard(other, authors, categories));

  return (
    <>
      {preview ? <PreviewNotice returnTo={item.href} /> : null}
      <article className="bl-page">
        <Container>
          <div className="ar-grid">
            <Breadcrumbs
              className="ar-crumbs"
              variant="page"
              label={t('breadcrumb')}
              items={[
                { label: t('home'), href: '/' },
                { label: t('insights'), href: '/insights' },
                { label: categoryName },
              ]}
            />

            <header className="ar-head">
              <p className="bl-meta">
                <ContentLink href={`/insights#${category}`} className="bl-meta__cat">
                  {categoryName}
                </ContentLink>
                <i className="bl-meta__dot" aria-hidden="true" />
                <span className="bl-meta__time">{t('minRead', { minutes })}</span>
              </p>
              <Heading level={1} variant="plain" className="ar-title">
                {title}
              </Heading>
              <div className="ar-byline">
                {person ? (
                  <div className="byline">
                    {person.photo ? (
                      <SiteImage image={person.photo} sizes="56px" className="byline__img" />
                    ) : null}
                    <div>
                      <p className="byline__name">{person.name}</p>
                      {person.role ? <p className="byline__role">{person.role}</p> : null}
                    </div>
                  </div>
                ) : null}
                {item.publishedAt ? (
                  <p className="ar-byline__date">
                    <time dateTime={item.publishedAt}>{formatDate(item.publishedAt, locale)}</time>
                  </p>
                ) : null}
              </div>
            </header>

            <div className="ar-hero">
              <div className="ar-hero__media">
                <SiteImage image={cover} sizes="(min-width: 1180px) 1100px, 100vw" priority />
              </div>
            </div>

            <ArticleToc
              headings={headings}
              labels={{ contents: t('contents'), onThisPage: t('onThisPage') }}
            />
            <div className="ar-body">
              <ArticleBody doc={body} />
              {person?.bio ? <AuthorBio person={person} /> : null}
            </div>
            <ArticleKeywords
              keywords={keywords}
              labels={{
                keywords: t('keywords'),
                showMore: t('showMore'),
                showLess: t('showLess'),
              }}
            />
          </div>
        </Container>
      </article>

      {related.length > 0 ? (
        <section className="ar-related" aria-labelledby="related-title">
          <Container>
            <div className="ar-related__head">
              <Heading level={2} variant="section-title" id="related-title">
                {t('related')}
              </Heading>
              <LinkCta href="/insights">{t('allInsights')}</LinkCta>
            </div>
            <ul className="bl-grid">
              {related.map((post) => (
                <li key={post.slug}>
                  <PostCard post={post} minRead={t.raw('minRead') as string} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <Contact content={page.contact} locale={locale} />
    </>
  );
}
