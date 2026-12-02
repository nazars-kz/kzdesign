import type { ComponentType, ReactNode } from 'react';

import {
  headingAnchor,
  type RichTextBlock,
  type RichTextCardKind,
  type RichTextDoc,
  type RichTextHeadingLevel,
  type RichTextInline,
  type RichTextMedia,
  richTextRenderSchema,
} from './rich-text';

/**
 * Renders validated rich text JSON to React elements. No HTML strings are ever
 * injected; unknown nodes are dropped. Projects style it by passing components.
 * Article blocks (image, quote, card) are drawn only when the project passes a component for them.
 */
export interface RichTextComponents {
  readonly paragraph?: ComponentType<{ children: ReactNode }>;
  /** `id` is the anchor (unique per document), `text` the plain heading text. */
  readonly heading?: ComponentType<{
    level: RichTextHeadingLevel;
    id: string;
    text: string;
    children: ReactNode;
  }>;
  readonly list?: ComponentType<{ ordered: boolean; children: ReactNode }>;
  readonly listItem?: ComponentType<{ children: ReactNode }>;
  readonly link?: ComponentType<{ href: string; external: boolean; children: ReactNode }>;
  readonly image?: ComponentType<{ image: RichTextMedia | null; alt: string; caption: string }>;
  readonly quote?: ComponentType<{
    author: string;
    role: string;
    logo: RichTextMedia | null;
    children: ReactNode;
  }>;
  readonly card?: ComponentType<{
    kind: RichTextCardKind;
    href: string;
    title: string;
    image: RichTextMedia | null;
  }>;
}

const Paragraph = ({ children }: { children: ReactNode }) => <p>{children}</p>;
const Heading = ({
  level,
  id,
  children,
}: {
  level: RichTextHeadingLevel;
  id: string;
  children: ReactNode;
}) => {
  const Tag = `h${level}` as const;
  return <Tag id={id}>{children}</Tag>;
};
const List = ({ ordered, children }: { ordered: boolean; children: ReactNode }) =>
  ordered ? <ol>{children}</ol> : <ul>{children}</ul>;
const ListItem = ({ children }: { children: ReactNode }) => <li>{children}</li>;
const Link = ({
  href,
  external,
  children,
}: {
  href: string;
  external: boolean;
  children: ReactNode;
}) => (
  <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
    {children}
  </a>
);

function plain(nodes: readonly RichTextInline[] | undefined): string {
  return (nodes ?? []).map((node) => (node.type === 'text' ? node.text : ' ')).join('');
}

export function RichText({
  doc,
  components = {},
}: {
  doc: RichTextDoc;
  components?: RichTextComponents;
}) {
  // Re-validate at render time: stored JSON is untrusted input.
  const parsed = richTextRenderSchema.safeParse(doc);
  if (!parsed.success) return null;
  const c = {
    paragraph: components.paragraph ?? Paragraph,
    heading: components.heading ?? Heading,
    list: components.list ?? List,
    listItem: components.listItem ?? ListItem,
    link: components.link ?? Link,
  };

  const inline = (nodes: readonly RichTextInline[] | undefined) =>
    (nodes ?? []).map((node, index) => {
      if (node.type === 'hardBreak') return <br key={index} />;
      let element: ReactNode = node.text;
      for (const mark of node.marks ?? []) {
        if (mark.type === 'bold') element = <strong>{element}</strong>;
        else if (mark.type === 'italic') element = <em>{element}</em>;
        else {
          const external = /^https?:\/\//i.test(mark.attrs.href);
          element = (
            <c.link href={mark.attrs.href} external={external || mark.attrs.target === '_blank'}>
              {element}
            </c.link>
          );
        }
      }
      return <span key={index}>{element}</span>;
    });

  // Anchors are unique per document (same algorithm as `richTextHeadings`).
  const used = new Map<string, number>();
  const anchorOf = (text: string) => {
    const base = headingAnchor(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  const block = (node: RichTextBlock, index: number): ReactNode => {
    switch (node.type) {
      case 'paragraph':
        return <c.paragraph key={index}>{inline(node.content)}</c.paragraph>;
      case 'heading': {
        const text = plain(node.content).trim();
        return (
          <c.heading key={index} level={node.attrs.level} id={anchorOf(text)} text={text}>
            {inline(node.content)}
          </c.heading>
        );
      }
      case 'bulletList':
      case 'orderedList':
        return (
          <c.list key={index} ordered={node.type === 'orderedList'}>
            {node.content.map((item, itemIndex) => (
              <c.listItem key={itemIndex}>{item.content.map(block)}</c.listItem>
            ))}
          </c.list>
        );
      case 'image': {
        const Image = components.image;
        return Image ? (
          <Image
            key={index}
            image={node.attrs.image ?? null}
            alt={node.attrs.alt}
            caption={node.attrs.caption}
          />
        ) : null;
      }
      case 'quote': {
        const Quote = components.quote;
        return Quote ? (
          <Quote
            key={index}
            author={node.attrs.author}
            role={node.attrs.role}
            logo={node.attrs.logo ?? null}
          >
            {node.content.map(block)}
          </Quote>
        ) : null;
      }
      case 'card': {
        const Card = components.card;
        return Card ? (
          <Card
            key={index}
            kind={node.attrs.kind}
            href={node.attrs.href}
            title={node.attrs.title}
            image={node.attrs.image ?? null}
          />
        ) : null;
      }
    }
  };

  return <>{parsed.data.content.map(block)}</>;
}
