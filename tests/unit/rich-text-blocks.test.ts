import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { definePage, defineSection } from '@/core/content/define';
import { f } from '@/core/content/fields';
import {
  type RichTextDoc,
  richTextDocSchema,
  richTextDocSchemaFor,
  richTextFromParagraphs,
  richTextHeadings,
  richTextMediaIds,
  richTextSeedToStored,
  richTextToPlainText,
  richTextWithMedia,
  RichTextBlockKind,
  RichTextCardKind,
} from '@/core/content/rich-text';
import { RichText } from '@/core/content/rich-text-render';
import { pageContentSchema } from '@/core/content/validation';
import { collectMediaIds, resolveImages, seedAssets, seedToStored } from '@/core/content/values';

const IMAGE_ID = '3f6c1f5e-2b0a-4a5e-9d3a-1c2b3c4d5e6f';
const LOGO_ID = '8a1c1f5e-2b0a-4a5e-9d3a-1c2b3c4d5e70';
const CARD_ID = '9b2d1f5e-2b0a-4a5e-9d3a-1c2b3c4d5e71';

const ALL = [RichTextBlockKind.Image, RichTextBlockKind.Quote, RichTextBlockKind.Card] as const;

const article: RichTextDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'First part' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] },
    {
      type: 'image',
      attrs: { mediaId: IMAGE_ID, alt: 'A chart', caption: 'Figure 1' },
    },
    {
      type: 'quote',
      attrs: { author: 'Vlad', role: 'Partner', logoMediaId: LOGO_ID, logoAlt: 'K&Z' },
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quoted words' }] }],
    },
    {
      type: 'card',
      attrs: {
        kind: RichTextCardKind.Service,
        href: '/services/saas',
        title: 'SaaS design',
        mediaId: CARD_ID,
      },
    },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'First part' }] },
  ],
};

describe('rich text article blocks', () => {
  it('plain fields keep rejecting blocks', () => {
    expect(richTextDocSchema.safeParse(article).success).toBe(false);
    expect(richTextDocSchemaFor([]).safeParse(article).success).toBe(false);
    expect(richTextDocSchemaFor(ALL).safeParse(article).success).toBe(true);
    expect(richTextDocSchemaFor([RichTextBlockKind.Image]).safeParse(article).success).toBe(false);
  });

  it('every image needs alt text, every card an internal page and a title', () => {
    const schema = richTextDocSchemaFor(ALL);
    const withAttrs = (block: RichTextDoc['content'][number]): RichTextDoc => ({
      type: 'doc',
      content: [block],
    });
    expect(
      schema.safeParse(
        withAttrs({ type: 'image', attrs: { mediaId: IMAGE_ID, alt: '', caption: '' } }),
      ).success,
    ).toBe(false);
    expect(
      schema.safeParse(
        withAttrs({
          type: 'card',
          attrs: { kind: 'page', href: 'https://example.com', title: 'x', mediaId: null },
        }),
      ).success,
    ).toBe(false);
    expect(
      schema.safeParse(
        withAttrs({
          type: 'card',
          attrs: { kind: 'page', href: '//evil.example', title: 'x', mediaId: null },
        }),
      ).success,
    ).toBe(false);
    expect(
      schema.safeParse(
        withAttrs({
          type: 'card',
          attrs: { kind: 'page', href: '/about', title: '', mediaId: null },
        }),
      ).success,
    ).toBe(false);
  });

  it('never stores media the loader resolved (the attribute is stripped on save)', () => {
    const forged: RichTextDoc = {
      type: 'doc',
      content: [
        {
          type: 'image',
          attrs: {
            mediaId: IMAGE_ID,
            alt: 'x',
            caption: '',
            image: {
              id: IMAGE_ID,
              src: 'https://evil.example/a.png',
              width: 1,
              height: 1,
              alt: 'x',
              blurDataURL: null,
            },
          },
        },
      ],
    };
    const parsed = richTextDocSchemaFor(ALL).parse(forged);
    expect(JSON.stringify(parsed)).not.toContain('evil.example');
  });

  it('counts caption and quote text, headings give unique anchors', () => {
    expect(richTextToPlainText(article)).toContain('Figure 1');
    expect(richTextToPlainText(article)).toContain('Quoted words');
    expect(richTextHeadings(article).map((heading) => heading.id)).toEqual([
      'first-part',
      'first-part-2',
    ]);
  });

  it('collects and resolves block media through the field walkers', () => {
    expect(richTextMediaIds(article).sort()).toEqual([CARD_ID, IMAGE_ID, LOGO_ID].sort());
    const page = definePage({
      id: 'post',
      path: '/post',
      label: 'Post',
      parent: null,
      seo: { title: 'Post' },
      sections: [
        defineSection({
          id: 'main',
          label: 'Main',
          fields: { body: f.richText({ blocks: ALL }), plain: f.richText() },
        }),
      ],
    });
    const content = { main: { body: article, plain: richTextFromParagraphs('Plain') } };
    expect(collectMediaIds(page, content).sort()).toEqual([CARD_ID, IMAGE_ID, LOGO_ID].sort());
    expect(pageContentSchema(page).safeParse(content).success).toBe(true);

    const resolved = resolveImages(page, content, (image) =>
      image.mediaId
        ? {
            id: image.mediaId,
            src: `/m/${image.mediaId}`,
            width: 10,
            height: 10,
            alt: image.alt,
            blurDataURL: null,
          }
        : null,
    );
    const body = resolved.main?.body as RichTextDoc;
    const image = body.content[2];
    expect(image?.type === 'image' && image.attrs.image?.src).toBe(`/m/${IMAGE_ID}`);
    const quote = body.content[3];
    expect(quote?.type === 'quote' && quote.attrs.logo?.alt).toBe('K&Z');
    // The plain field is left alone.
    expect(resolved.main?.plain).toEqual(content.main.plain);
  });

  it('turns seed asset names into media ids', () => {
    const seed: RichTextDoc = {
      type: 'doc',
      content: [
        { type: 'image', attrs: { mediaId: null, alt: 'A', caption: '', asset: 'chart.webp' } },
        {
          type: 'quote',
          attrs: {
            author: '',
            role: '',
            logoMediaId: null,
            logoAlt: 'K&Z',
            logoAsset: 'logo.webp',
          },
          content: [{ type: 'paragraph' }],
        },
      ],
    };
    const stored = richTextSeedToStored(
      seed,
      new Map([
        ['chart.webp', IMAGE_ID],
        ['logo.webp', LOGO_ID],
      ]),
    );
    expect(richTextMediaIds(stored).sort()).toEqual([IMAGE_ID, LOGO_ID].sort());
    expect(JSON.stringify(stored)).not.toContain('chart.webp');

    const page = definePage({
      id: 'seeded',
      path: '/seeded',
      label: 'Seeded',
      parent: null,
      seo: { title: 'Seeded' },
      sections: [
        defineSection({ id: 'main', label: 'Main', fields: { body: f.richText({ blocks: ALL }) } }),
      ],
      seed: { en: { main: { body: seed } } },
    });
    expect(seedAssets(page).sort()).toEqual(['chart.webp', 'logo.webp']);
    const storedSeed = seedToStored(
      page,
      { main: { body: seed } },
      new Map([['chart.webp', IMAGE_ID]]),
    );
    expect(richTextMediaIds(storedSeed?.main?.body as RichTextDoc)).toEqual([IMAGE_ID]);
  });

  it('renders the blocks with the components the project passes, and skips the rest', () => {
    const withMedia = richTextWithMedia(article, (mediaId, alt) => ({
      id: mediaId,
      src: `/m/${mediaId}`,
      width: 1,
      height: 1,
      alt,
      blurDataURL: null,
    }));
    const html = renderToStaticMarkup(
      createElement(RichText, {
        doc: withMedia,
        components: {
          image: ({ image, caption }) =>
            createElement('figure', { 'data-src': image?.src }, caption),
          quote: ({ author, children }) =>
            createElement('blockquote', { 'data-by': author }, children),
          card: ({ href, title }) => createElement('a', { href, 'data-card': true }, title),
        },
      }),
    );
    expect(html).toContain('id="first-part"');
    expect(html).toContain('id="first-part-2"');
    expect(html).toContain(`data-src="/m/${IMAGE_ID}"`);
    expect(html).toContain('data-by="Vlad"');
    expect(html).toContain('href="/services/saas"');
    // Without components the blocks are not drawn, the text still is.
    const bare = renderToStaticMarkup(createElement(RichText, { doc: withMedia }));
    expect(bare).toContain('Hello');
    expect(bare).not.toContain('Figure 1');
  });
});
