'use client';

import {
  mergeAttributes,
  Node,
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from '@tiptap/react';
import { Trash2Icon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { MediaPicker } from '@/admin/components/media/media-picker';
import { Button } from '@/admin/ui/button';
import { Input } from '@/admin/ui/input';
import { RICH_TEXT_CARD_KINDS, RichTextBlockKind } from '@/core/content/rich-text';
import { cn } from 'cn';

import { useEditor } from '../editor-context';
import { SELECT_CLASS, TargetSelect, useLinkTargets } from './link-target-picker';

/** Article blocks inside the Tiptap editor: image with caption, quote, card to a page. */

/** The document may hold the article blocks next to the normal blocks (but not inside lists). */
export const ArticleDoc = Node.create({
  name: 'doc',
  topNode: true,
  content: '(block | articleBlock)+',
});

function Frame({
  label,
  selected,
  onDelete,
  children,
}: {
  label: string;
  selected: boolean;
  onDelete: () => void;
  children: ReactNode;
}) {
  const { readOnly } = useEditor();
  return (
    <NodeViewWrapper
      className={cn(
        'my-3 rounded-lg border bg-muted/30 p-3 text-sm',
        selected && 'ring-2 ring-ring/50',
      )}
    >
      <div className="mb-2 flex items-center justify-between" contentEditable={false}>
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </span>
        {readOnly ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={onDelete}
          >
            <Trash2Icon />
          </Button>
        )}
      </div>
      {children}
    </NodeViewWrapper>
  );
}

function Labeled({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1" contentEditable={false}>
      <label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function ImageView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const { media, addMedia, readOnly } = useEditor();
  const id = useId();
  const mediaId = (node.attrs.mediaId as string | null) ?? null;
  return (
    <Frame label="Image" selected={selected} onDelete={deleteNode}>
      <div className="flex flex-col gap-3" contentEditable={false}>
        <MediaPicker
          id={`${id}-media`}
          label="Image"
          mediaId={mediaId}
          preview={mediaId ? media[mediaId] : undefined}
          onChange={(next) => updateAttributes({ mediaId: next })}
          onUploaded={addMedia}
          readOnly={readOnly}
        />
        <Labeled label="Description for screen readers (alt text), required" htmlFor={`${id}-alt`}>
          <Input
            id={`${id}-alt`}
            value={String(node.attrs.alt ?? '')}
            readOnly={readOnly}
            onChange={(event) => updateAttributes({ alt: event.target.value })}
          />
        </Labeled>
        <Labeled label="Caption under the image (optional)" htmlFor={`${id}-caption`}>
          <Input
            id={`${id}-caption`}
            value={String(node.attrs.caption ?? '')}
            readOnly={readOnly}
            onChange={(event) => updateAttributes({ caption: event.target.value })}
          />
        </Labeled>
      </div>
    </Frame>
  );
}

function QuoteView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const { media, addMedia, readOnly } = useEditor();
  const id = useId();
  const logoId = (node.attrs.logoMediaId as string | null) ?? null;
  return (
    <Frame label="Quote" selected={selected} onDelete={deleteNode}>
      <div className="flex flex-col gap-3">
        <div className="rounded-md border border-s-4 border-s-primary bg-background px-3 py-2">
          <NodeViewContent className="min-h-6 text-base" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2" contentEditable={false}>
          <Labeled label="Who said it (optional)" htmlFor={`${id}-author`}>
            <Input
              id={`${id}-author`}
              value={String(node.attrs.author ?? '')}
              readOnly={readOnly}
              onChange={(event) => updateAttributes({ author: event.target.value })}
            />
          </Labeled>
          <Labeled label="Position or source (optional)" htmlFor={`${id}-role`}>
            <Input
              id={`${id}-role`}
              value={String(node.attrs.role ?? '')}
              readOnly={readOnly}
              onChange={(event) => updateAttributes({ role: event.target.value })}
            />
          </Labeled>
        </div>
        <div className="flex flex-col gap-2" contentEditable={false}>
          <span className="text-xs text-muted-foreground">Logo of the source (optional)</span>
          <MediaPicker
            id={`${id}-logo`}
            label="Logo of the source"
            mediaId={logoId}
            preview={logoId ? media[logoId] : undefined}
            onChange={(next) => updateAttributes({ logoMediaId: next })}
            onUploaded={addMedia}
            readOnly={readOnly}
          />
          {logoId ? (
            <Labeled
              label="Name of the source (alt text for the logo), required"
              htmlFor={`${id}-logo-alt`}
            >
              <Input
                id={`${id}-logo-alt`}
                value={String(node.attrs.logoAlt ?? '')}
                readOnly={readOnly}
                onChange={(event) => updateAttributes({ logoAlt: event.target.value })}
              />
            </Labeled>
          ) : null}
        </div>
      </div>
    </Frame>
  );
}

function CardView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const { media, addMedia, readOnly } = useEditor();
  const { targets, loading } = useLinkTargets();
  const id = useId();
  const mediaId = (node.attrs.mediaId as string | null) ?? null;
  const href = String(node.attrs.href ?? '');
  return (
    <Frame label="Card" selected={selected} onDelete={deleteNode}>
      <div className="flex flex-col gap-3" contentEditable={false}>
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <Labeled label="Label on the card" htmlFor={`${id}-kind`}>
            <select
              id={`${id}-kind`}
              className={SELECT_CLASS}
              value={String(node.attrs.kind)}
              disabled={readOnly}
              onChange={(event) => updateAttributes({ kind: event.target.value })}
            >
              {RICH_TEXT_CARD_KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Where the card leads" htmlFor={`${id}-href`}>
            <TargetSelect
              id={`${id}-href`}
              value={href}
              targets={targets}
              loading={loading}
              disabled={readOnly}
              onChange={(target, next) => {
                const previous = targets.find((candidate) => candidate.href === href);
                const title = String(node.attrs.title ?? '');
                // Keep a title the editor typed; fill it in (or follow the page) otherwise.
                const follows = title === '' || title === previous?.label;
                updateAttributes({
                  href: next,
                  ...(follows && target ? { title: target.label } : {}),
                });
              }}
            />
          </Labeled>
        </div>
        <Labeled label="Title on the card" htmlFor={`${id}-title`}>
          <Input
            id={`${id}-title`}
            value={String(node.attrs.title ?? '')}
            readOnly={readOnly}
            onChange={(event) => updateAttributes({ title: event.target.value })}
          />
        </Labeled>
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Small picture (optional)</span>
          <MediaPicker
            id={`${id}-thumb`}
            label="Card picture"
            mediaId={mediaId}
            preview={mediaId ? media[mediaId] : undefined}
            onChange={(next) => updateAttributes({ mediaId: next })}
            onUploaded={addMedia}
            readOnly={readOnly}
          />
        </div>
      </div>
    </Frame>
  );
}

const attr = <T,>(value: T) => ({ default: value });

export const ImageBlock = Node.create({
  name: RichTextBlockKind.Image,
  group: 'articleBlock',
  atom: true,
  draggable: true,
  addAttributes() {
    return { mediaId: attr<string | null>(null), alt: attr(''), caption: attr('') };
  },
  parseHTML() {
    return [{ tag: 'div[data-block="image"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-block': 'image' }, HTMLAttributes)];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});

export const QuoteBlock = Node.create({
  name: RichTextBlockKind.Quote,
  group: 'articleBlock',
  content: 'paragraph+',
  defining: true,
  isolating: true,
  draggable: true,
  addAttributes() {
    return {
      author: attr(''),
      role: attr(''),
      logoMediaId: attr<string | null>(null),
      logoAlt: attr(''),
    };
  },
  parseHTML() {
    return [{ tag: 'blockquote[data-block="quote"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['blockquote', mergeAttributes({ 'data-block': 'quote' }, HTMLAttributes), 0];
  },
  addNodeView() {
    return ReactNodeViewRenderer(QuoteView);
  },
});

export const CardBlock = Node.create({
  name: RichTextBlockKind.Card,
  group: 'articleBlock',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      kind: attr('service'),
      href: attr(''),
      title: attr(''),
      mediaId: attr<string | null>(null),
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-block="card"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-block': 'card' }, HTMLAttributes)];
  },
  addNodeView() {
    return ReactNodeViewRenderer(CardView);
  },
});

export const BLOCK_EXTENSIONS = {
  [RichTextBlockKind.Image]: ImageBlock,
  [RichTextBlockKind.Quote]: QuoteBlock,
  [RichTextBlockKind.Card]: CardBlock,
} as const;
