/** Insights list (/insights): the title, category tabs and the articles from the newest. */
import { getTranslations } from 'next-intl/server';

import type { CollectionListViewProps } from '@/core/collections/list-route';

import { getBlogAuthors, getBlogCategories, toPostCard } from '../blog';
import { BlogBrowser } from '../components/blog/blog-browser';
import { Container } from '../components/ui/layout';
import { Heading } from '../components/ui/typography';

export async function InsightsView({
  content,
  list,
  locale,
}: CollectionListViewProps<'insights', 'insights'>) {
  const [t, authors, categories] = await Promise.all([
    getTranslations('blog'),
    getBlogAuthors(locale),
    getBlogCategories(locale),
  ]);
  return (
    <>
      <section className="bl-hero bl-page" aria-labelledby="page-title">
        <Container>
          <Heading level={1} variant="h1" id="page-title">
            {content.hero.title}
          </Heading>
        </Container>
      </section>
      <BlogBrowser
        items={list.items.map((item) => toPostCard(item, authors, categories))}
        categories={categories}
        labels={{
          filters: t('filters'),
          allCategories: t('allCategories'),
          loadMore: t('loadMore'),
          showing: t.raw('showing') as string,
          minRead: t.raw('minRead') as string,
          articles: t('articles'),
          empty: t('empty'),
        }}
      />
    </>
  );
}
