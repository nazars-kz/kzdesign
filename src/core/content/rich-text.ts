import { z } from 'zod';

/**
 * Limited rich text, stored as a Tiptap/ProseMirror-compatible JSON document.
 * Only the node and mark types below are accepted (validated on save and again
 * when rendering), so stored content can never inject arbitrary HTML.
 *
 * Plain fields allow paragraphs, headings and lists. A field can switch on article
 * blocks (`f.richText({ blocks: [...] })`): an image with caption, a quote and a
 * card that leads to a page of the site. Blocks hold media ids; the loader adds
 * the resolved media (`image`, `logo`) after validation, and those two attributes are
 * rejected when content is saved.
 */

export const RICH_TEXT_HEADING_LEVELS = [2, 3, 4] as const;
export type RichTextHeadingLevel = (typeof RICH_TEXT_HEADING_LEVELS)[number];

/** Optional article blocks a rich text field can allow. */
export const RichTextBlockKind = {
  Image: 'image',
  Quote: 'quote',
  Card: 'card',
} as const;
export type RichTextBlockKind = (typeof RichTextBlockKind)[keyof typeof RichTextBlockKind];
export const RICH_TEXT_BLOCK_KINDS = Object.values(RichTextBlockKind);

/** What a card leads to (shown as its small label). */
export const RichTextCardKind = {
  Service: 'service',
  Platform: 'platform',
  Industry: 'industry',
  Page: 'page',
} as const;
export type RichTextCardKind = (typeof RichTextCardKind)[keyof typeof RichTextCardKind];
export const RICH_TEXT_CARD_KINDS: ReadonlyArray<{ value: RichTextCardKind; label: string }> = [
  { value: RichTextCardKind.Service, label: 'Service' },
  { value: RichTextCardKind.Platform, label: 'Platform' },
  { value: RichTextCardKind.Industry, label: 'Industry' },
  { value: RichTextCardKind.Page, label: 'Page' },
];

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
/** A card leads to a page of this site. */
const INTERNAL_PATH = /^\/(?!\/)\S*$/;

export const richTextLinkSchema = z.object({
  type: z.literal('link'),
  attrs: z.object({
    href: z
      .string()
      .trim()
      .max(2000)
      .regex(SAFE_HREF, 'Links must be http(s), mailto:, tel:, a relative path or an anchor.'),
    target: z.enum(['_blank']).nullable().optional(),
  }),
});

export const richTextMarkSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }),
  z.object({ type: z.literal('italic') }),
  richTextLinkSchema,
]);
export type RichTextMark = z.infer<typeof richTextMarkSchema>;

export interface RichTextTextNode {
  readonly type: 'text';
  readonly text: string;
  readonly marks?: RichTextMark[];
}
export interface RichTextHardBreak {
  readonly type: 'hardBreak';
}
export type RichTextInline = RichTextTextNode | RichTextHardBreak;

export interface RichTextParagraph {
  readonly type: 'paragraph';
  readonly content?: RichTextInline[];
}
export interface RichTextHeading {
  readonly type: 'heading';
  readonly attrs: { readonly level: RichTextHeadingLevel };
  readonly content?: RichTextInline[];
}
export interface RichTextListItem {
  readonly type: 'listItem';
  readonly content: RichTextParagraph[];
}
export interface RichTextList {
  readonly type: 'bulletList' | 'orderedList';
  readonly content: RichTextListItem[];
}

/** Media of a block as the public site receives it (same shape as `ResolvedImage`). */
export interface RichTextMedia {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly blurDataURL: string | null;
}
export interface RichTextImage {
  readonly type: 'image';
  readonly attrs: {
    readonly mediaId: string | null;
    readonly alt: string;
    readonly caption: string;
    /** Seed only: name of a file in src/content/seed/assets/ (replaces mediaId on import). */
    readonly asset?: string;
    /** Added by the loader; never stored. */
    readonly image?: RichTextMedia | null;
  };
}
export interface RichTextQuote {
  readonly type: 'quote';
  readonly attrs: {
    readonly author: string;
    readonly role: string;
    readonly logoMediaId: string | null;
    readonly logoAlt: string;
    /** Seed only: file name of the source logo. */
    readonly logoAsset?: string;
    /** Added by the loader; never stored. */
    readonly logo?: RichTextMedia | null;
  };
  readonly content: RichTextParagraph[];
}
export interface RichTextCard {
  readonly type: 'card';
  readonly attrs: {
    readonly kind: RichTextCardKind;
    readonly href: string;
    readonly title: string;
    readonly mediaId: string | null;
    /** Seed only: file name of the card picture. */
    readonly asset?: string;
    /** Added by the loader; never stored. */
    readonly image?: RichTextMedia | null;
  };
}
export type RichTextArticleBlock = RichTextImage | RichTextQuote | RichTextCard;

export type RichTextBlock =
  RichTextParagraph | RichTextHeading | RichTextList | RichTextImage | RichTextQuote | RichTextCard;

export interface RichTextDoc {
  readonly type: 'doc';
  readonly content: RichTextBlock[];
}

const textNodeSchema = z.object({
  type: z.literal('text'),
  text: z.string().max(10_000),
  marks: z.array(richTextMarkSchema).max(5).optional(),
});
const inlineSchema = z.discriminatedUnion('type', [
  textNodeSchema,
  z.object({ type: z.literal('hardBreak') }),
]);
const paragraphSchema = z.object({
  type: z.literal('paragraph'),
  content: z.array(inlineSchema).max(500).optional(),
});
const headingSchema = z.object({
  type: z.literal('heading'),
  attrs: z.object({ level: z.union(RICH_TEXT_HEADING_LEVELS.map((level) => z.literal(level))) }),
  content: z.array(inlineSchema).max(500).optional(),
});
const listItemSchema = z.object({
  type: z.literal('listItem'),
  content: z.array(paragraphSchema).min(1).max(20),
});
const listSchema = z.object({
  type: z.enum(['bulletList', 'orderedList']),
  content: z.array(listItemSchema).min(1).max(100),
});

const mediaIdSchema = z.uuid().nullable();
/** Media the loader attached (trusted: it never passes through the save validators). */
const resolvedMediaSchema = z.object({
  id: z.string(),
  src: z.string().max(2000),
  width: z.number(),
  height: z.number(),
  alt: z.string(),
  blurDataURL: z.string().nullable(),
});
const resolvedAttr = z.union([resolvedMediaSchema, z.null()]).optional();

function imageSchema(resolved: boolean) {
  return z.object({
    type: z.literal('image'),
    attrs: z
      .object({
        mediaId: mediaIdSchema,
        alt: z.string().trim().max(250, 'Use at most 250 characters.'),
        caption: z.string().trim().max(300, 'Use at most 300 characters.'),
        ...(resolved ? { image: resolvedAttr } : {}),
      })
      .superRefine((attrs, ctx) => {
        if (attrs.mediaId && !attrs.alt)
          ctx.addIssue({
            code: 'custom',
            message: 'Describe every image for screen readers (alt text).',
          });
      }),
  });
}
function quoteSchema(resolved: boolean) {
  return z.object({
    type: z.literal('quote'),
    attrs: z
      .object({
        author: z.string().trim().max(120),
        role: z.string().trim().max(160),
        logoMediaId: mediaIdSchema,
        logoAlt: z.string().trim().max(120),
        ...(resolved ? { logo: resolvedAttr } : {}),
      })
      .superRefine((attrs, ctx) => {
        if (attrs.logoMediaId && !attrs.logoAlt)
          ctx.addIssue({ code: 'custom', message: 'Name the source whose logo you added.' });
      }),
    content: z.array(paragraphSchema).min(1).max(5),
  });
}
function cardSchema(resolved: boolean) {
  return z.object({
    type: z.literal('card'),
    attrs: z.object({
      kind: z.enum(RICH_TEXT_CARD_KINDS.map((kind) => kind.value) as [string, ...string[]]),
      href: z
        .string()
        .trim()
        .max(2000)
        .regex(INTERNAL_PATH, 'A card leads to a page of this site: choose one from the list.'),
      title: z.string().trim().min(1, 'Every card needs a title.').max(120),
      mediaId: mediaIdSchema,
      ...(resolved ? { image: resolvedAttr } : {}),
    }),
  });
}

type BlockSchema =
  | typeof paragraphSchema
  | typeof headingSchema
  | typeof listSchema
  | ReturnType<typeof imageSchema>
  | ReturnType<typeof quoteSchema>
  | ReturnType<typeof cardSchema>;

function blockSchemas(
  blocks: readonly RichTextBlockKind[],
  resolved: boolean,
): [BlockSchema, ...BlockSchema[]] {
  const all: BlockSchema[] = [paragraphSchema, headingSchema, listSchema];
  if (blocks.includes(RichTextBlockKind.Image)) all.push(imageSchema(resolved));
  if (blocks.includes(RichTextBlockKind.Quote)) all.push(quoteSchema(resolved));
  if (blocks.includes(RichTextBlockKind.Card)) all.push(cardSchema(resolved));
  return all as [BlockSchema, ...BlockSchema[]];
}

/** Validator for stored documents of a field that allows the given blocks. */
export function richTextDocSchemaFor(
  blocks: readonly RichTextBlockKind[] = [],
): z.ZodType<RichTextDoc> {
  return z.object({
    type: z.literal('doc'),
    content: z.array(z.discriminatedUnion('type', blockSchemas(blocks, false))).max(500),
  }) as unknown as z.ZodType<RichTextDoc>;
}

/** Plain documents: paragraphs, headings and lists. */
export const richTextDocSchema: z.ZodType<RichTextDoc> = z.object({
  type: z.literal('doc'),
  content: z
    .array(z.discriminatedUnion('type', [paragraphSchema, headingSchema, listSchema]))
    .max(200),
});

/** Renderer validator: every block, plus the resolved media the loader attached. */
export const richTextRenderSchema = richTextDocSchemaForRender();
function richTextDocSchemaForRender(): z.ZodType<RichTextDoc> {
  return z.object({
    type: z.literal('doc'),
    content: z
      .array(z.discriminatedUnion('type', blockSchemas(RICH_TEXT_BLOCK_KINDS, true)))
      .max(500),
  }) as unknown as z.ZodType<RichTextDoc>;
}

export const EMPTY_RICH_TEXT: RichTextDoc = { type: 'doc', content: [] };

function inlineText(nodes: readonly RichTextInline[] | undefined): string {
  return (nodes ?? []).map((node) => (node.type === 'text' ? node.text : '\n')).join('');
}

/** Plain text of a document (character limits, previews, completeness checks, reading time). */
export function richTextToPlainText(doc: RichTextDoc): string {
  const blockText = (block: RichTextBlock): string => {
    switch (block.type) {
      case 'bulletList':
      case 'orderedList':
        return block.content.map((item) => item.content.map(blockText).join('\n')).join('\n');
      case 'quote':
        return block.content.map(blockText).join('\n');
      case 'image':
        return block.attrs.caption;
      case 'card':
        return '';
      case 'paragraph':
      case 'heading':
        return inlineText(block.content);
    }
  };
  return doc.content.map(blockText).join('\n').trim();
}

/**
 * Headings of a document in order (table of contents, anchors). `text` is plain, `id` a unique
 * URL-safe anchor; ids are unique across all levels, so the renderer and the table agree.
 */
export function richTextHeadings(
  doc: RichTextDoc,
  levels: readonly RichTextHeadingLevel[] = RICH_TEXT_HEADING_LEVELS,
): Array<{ level: RichTextHeadingLevel; text: string; id: string }> {
  const used = new Map<string, number>();
  const out: Array<{ level: RichTextHeadingLevel; text: string; id: string }> = [];
  for (const block of doc.content) {
    if (block.type !== 'heading') continue;
    const text = inlineText(block.content).trim();
    const base = headingAnchor(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    if (levels.includes(block.attrs.level))
      out.push({
        level: block.attrs.level,
        text,
        id: count === 0 ? base : `${base}-${count + 1}`,
      });
  }
  return out;
}

/** Lowercase URL-safe anchor of a heading ("What happens to juniors?" → "what-happens-to-juniors"). */
export function headingAnchor(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

/** Media ids used by the blocks of a document (usage tracking, batched lookup). */
export function richTextMediaIds(doc: RichTextDoc): string[] {
  const ids: string[] = [];
  for (const block of doc.content) {
    if (block.type === 'image' && block.attrs.mediaId) ids.push(block.attrs.mediaId);
    else if (block.type === 'quote' && block.attrs.logoMediaId) ids.push(block.attrs.logoMediaId);
    else if (block.type === 'card' && block.attrs.mediaId) ids.push(block.attrs.mediaId);
  }
  return ids;
}

/** A copy of the document whose blocks carry the media returned by `resolve` (loader step). */
export function richTextWithMedia(
  doc: RichTextDoc,
  resolve: (mediaId: string, alt: string) => RichTextMedia | null,
): RichTextDoc {
  return {
    ...doc,
    content: doc.content.map((block): RichTextBlock => {
      if (block.type === 'image')
        return {
          ...block,
          attrs: {
            ...block.attrs,
            image: block.attrs.mediaId ? resolve(block.attrs.mediaId, block.attrs.alt) : null,
          },
        };
      if (block.type === 'quote')
        return {
          ...block,
          attrs: {
            ...block.attrs,
            logo: block.attrs.logoMediaId
              ? resolve(block.attrs.logoMediaId, block.attrs.logoAlt)
              : null,
          },
        };
      if (block.type === 'card')
        return {
          ...block,
          attrs: {
            ...block.attrs,
            image: block.attrs.mediaId ? resolve(block.attrs.mediaId, '') : null,
          },
        };
      return block;
    }),
  };
}

/** Builds a document from plain paragraphs (seed content, tests). */
export function richTextFromParagraphs(...paragraphs: string[]): RichTextDoc {
  return {
    type: 'doc',
    content: paragraphs.map((text) => ({
      type: 'paragraph',
      content: text ? [{ type: 'text', text }] : [],
    })),
  };
}

/** Seed asset names used by the blocks of a seed document. */
export function richTextSeedAssets(doc: RichTextDoc): string[] {
  const names: string[] = [];
  for (const block of doc.content) {
    if (block.type === 'image' && block.attrs.asset) names.push(block.attrs.asset);
    else if (block.type === 'quote' && block.attrs.logoAsset) names.push(block.attrs.logoAsset);
    else if (block.type === 'card' && block.attrs.asset) names.push(block.attrs.asset);
  }
  return names;
}

/** Seed document → stored document: asset names become media ids (unknown assets stay empty). */
export function richTextSeedToStored(
  doc: RichTextDoc,
  assetIds: ReadonlyMap<string, string>,
): RichTextDoc {
  const idOf = (asset: string | undefined) => (asset ? (assetIds.get(asset) ?? null) : null);
  return {
    ...doc,
    content: doc.content.map((block): RichTextBlock => {
      if (block.type === 'image') {
        const { asset, mediaId, ...rest } = block.attrs;
        return { ...block, attrs: { ...rest, mediaId: asset ? idOf(asset) : mediaId } };
      }
      if (block.type === 'quote') {
        const { logoAsset, logoMediaId, ...rest } = block.attrs;
        return {
          ...block,
          attrs: { ...rest, logoMediaId: logoAsset ? idOf(logoAsset) : logoMediaId },
        };
      }
      if (block.type === 'card') {
        const { asset, mediaId, ...rest } = block.attrs;
        return { ...block, attrs: { ...rest, mediaId: asset ? idOf(asset) : mediaId } };
      }
      return block;
    }),
  };
}
