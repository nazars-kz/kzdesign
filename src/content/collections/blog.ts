/**
 * COLLECTION: Insights (the blog). One article per item at /insights/<slug>; editors write them in
 * Pages → Blog & lists → Insights. The text is one rich text field with article blocks (pictures with
 * captions, quotes, cards to pages of the site). Design: design/blog/ (local prototype).
 * See docs/CONTENT_SCHEMA.md § Collections and docs/project/BLOG.md.
 */
import {
  defineCollection,
  MissingTranslation,
  StructuredDataType,
} from '@/core/content/collection';
import { f } from '@/core/content/fields';
import { RichTextBlockKind } from '@/core/content/rich-text';

import {
  WHEN_THE_WATER_RISES_EXCERPT,
  whenTheWaterRises,
} from '../blog-articles/when-the-water-rises';
import { AUTHORS_SOURCE } from '../globals/authors';

export const BLOG_CATEGORIES = [
  { value: 'saas', label: 'SaaS' },
  { value: 'product-design', label: 'Product design' },
  { value: 'ai', label: 'AI in product' },
  { value: 'web-design', label: 'Web design' },
] as const;

export const blog = defineCollection({
  id: 'insights',
  label: 'Insights',
  itemLabel: 'Article',
  listPageId: 'insights',
  itemPath: '/insights/:slug',
  uiTexts: ['blog'],
  fields: {
    title: f.text({ label: 'Title', required: true, max: 120 }),
    category: f.select({
      label: 'Category',
      localized: false,
      options: BLOG_CATEGORIES,
      help: 'Shown on the card and as a filter on the Insights page.',
    }),
    author: f.reference({
      label: 'Author',
      source: AUTHORS_SOURCE,
      labelField: 'name',
      required: true,
      help: 'Pick a person from the list, or add a new one right here.',
    }),
    cover: f.image({
      label: 'Preview picture',
      localized: false,
      required: true,
      recommendedSize: '1600×1000 (16:10)',
      help: 'The card on the Insights page, the top of the article and the link preview.',
    }),
    excerpt: f.textarea({
      label: 'Short description',
      max: 300,
      rows: 3,
      help: 'The meta description of the article (150–160 characters is best).',
    }),
    body: f.richText({
      label: 'Article',
      required: true,
      blocks: [RichTextBlockKind.Image, RichTextBlockKind.Quote, RichTextBlockKind.Card],
      help: 'Paste the text, mark headings (H2 are the table of contents), and add pictures, quotes and cards where they belong. Select words and use the link button to link them.',
    }),
    keywords: f.list({
      label: 'Keywords',
      of: f.text({ max: 40 }),
      max: 40,
      help: 'Shown under the article for readers and search engines.',
    }),
  },
  titleField: 'title',
  summaryField: 'excerpt',
  imageField: 'cover',
  sort: { by: 'publishedAt', direction: 'desc' },
  // One page holds the whole list: the Insights page filters and loads more without leaving it.
  pageSize: 100,
  missingTranslation: MissingTranslation.Fallback,
  structuredData: StructuredDataType.BlogPosting,
  seed: [
    {
      slug: 'when-the-water-rises',
      publishedAt: '2026-11-30',
      content: {
        en: {
          title: 'When the water rises: how AI is changing the value of design expertise',
          category: 'ai',
          author: 'vlad',
          cover: {
            asset: 'blog-when-the-water-rises.webp',
            alt: 'Abstract grainy waves in orange and graphite on a light background',
          },
          excerpt: WHEN_THE_WATER_RISES_EXCERPT,
          body: whenTheWaterRises,
          keywords: [
            'AI and design',
            'future of design',
            'design expertise',
            'AI in product design',
            'UX architect',
            'design partner',
            'junior designers',
            'senior designers',
            'design careers',
            'will AI replace designers',
            'design education',
            'product strategy',
            'design judgement',
            'UX consulting',
            'hiring a design studio',
            'generative AI',
            'digital product design',
            'design industry trends',
          ],
        },
      },
    },
  ],
});
