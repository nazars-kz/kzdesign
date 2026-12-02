'use client';

import Link from '@tiptap/extension-link';
import {
  EditorContent,
  useEditor as useTiptap,
  type Editor,
  type JSONContent,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  BoldIcon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  ImageIcon,
  ItalicIcon,
  LayoutPanelLeftIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  Redo2Icon,
  Undo2Icon,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Controller } from 'react-hook-form';

import { Button } from '@/admin/ui/button';
import { Input } from '@/admin/ui/input';
import { Toggle } from '@/admin/ui/toggle';
import type { RichTextField } from '@/core/content/fields';
import {
  EMPTY_RICH_TEXT,
  RICH_TEXT_HEADING_LEVELS,
  RichTextBlockKind,
  RichTextCardKind,
  type RichTextDoc,
} from '@/core/content/rich-text';

import { useEditor } from '../editor-context';
import { FieldShell } from './field-shell';
import { TargetSelect, useLinkTargets } from './link-target-picker';
import { ArticleDoc, BLOCK_EXTENSIONS } from './rich-text-blocks';
import { controlId, type FieldControlProps } from './types';

const NO_BLOCKS: readonly RichTextBlockKind[] = [];
const EXTERNAL_URL = /^https?:\/\//;

/**
 * Tiptap configured to produce exactly the node/mark types allowed by the field's validator
 * (paragraphs, headings, lists; plus the article blocks the field switches on).
 */
function buildExtensions(blocks: readonly RichTextBlockKind[]) {
  const withBlocks = blocks.length > 0;
  return [
    StarterKit.configure({
      heading: { levels: [...RICH_TEXT_HEADING_LEVELS] },
      blockquote: false,
      code: false,
      codeBlock: false,
      horizontalRule: false,
      strike: false,
      underline: false,
      link: false,
      ...(withBlocks ? { document: false as const } : {}),
    }),
    Link.configure({ openOnClick: false, autolink: true, protocols: ['mailto', 'tel'] }),
    ...(withBlocks ? [ArticleDoc, ...blocks.map((block) => BLOCK_EXTENSIONS[block])] : []),
  ];
}

const NEW_BLOCKS: Record<RichTextBlockKind, JSONContent> = {
  [RichTextBlockKind.Image]: { type: 'image', attrs: { mediaId: null, alt: '', caption: '' } },
  [RichTextBlockKind.Quote]: {
    type: 'quote',
    attrs: { author: '', role: '', logoMediaId: null, logoAlt: '' },
    content: [{ type: 'paragraph' }],
  },
  [RichTextBlockKind.Card]: {
    type: 'card',
    attrs: { kind: RichTextCardKind.Service, href: '', title: '', mediaId: null },
  },
};

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Toggle
      size="sm"
      aria-label={label}
      pressed={Boolean(active)}
      onPressedChange={() => onClick()}
    >
      {children}
    </Toggle>
  );
}

/** Choose a page of the site or type a web address for the selected text. */
function LinkPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const { targets, loading } = useLinkTargets();
  const previous = (editor.getAttributes('link').href as string | undefined) ?? '';
  const internal = previous.startsWith('/') && !previous.startsWith('//');
  const [page, setPage] = useState(internal ? previous : '');
  const [url, setUrl] = useState(internal ? '' : previous);
  const href = (url.trim() || page).trim();
  const hasText = !editor.state.selection.empty || previous !== '';
  const apply = () => {
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href, target: EXTERNAL_URL.test(href) ? '_blank' : null })
      .run();
    onClose();
  };
  return (
    <div className="flex flex-col gap-2 border-b bg-muted/40 p-2 text-sm">
      <p className="text-xs text-muted-foreground">
        {hasText
          ? 'Where should the selected text lead?'
          : 'Select the words you want to turn into a link, then choose where it leads.'}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          A page of this site
          <TargetSelect
            value={page}
            targets={targets}
            loading={loading}
            onChange={(_target, next) => {
              setPage(next);
              if (next) setUrl('');
            }}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          or a web address
          <Input
            value={url}
            placeholder="https://…, mailto:…"
            onChange={(event) => {
              setUrl(event.target.value);
              if (event.target.value) setPage('');
            }}
          />
        </label>
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" disabled={!hasText || href === ''} onClick={apply}>
          {previous ? 'Update link' : 'Add link'}
        </Button>
        {previous ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              onClose();
            }}
          >
            Remove link
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Toolbar({ editor, blocks }: { editor: Editor; blocks: readonly RichTextBlockKind[] }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const insert = (block: RichTextBlockKind) =>
    editor.chain().focus().insertContent(NEW_BLOCKS[block]).run();
  return (
    // Stays in view under the editor's own header while a long article scrolls (--editor-bar-h is set there).
    <div className="sticky top-[calc(3.5rem+var(--editor-bar-h,4.5rem))] z-[4] rounded-t-md bg-background">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b p-1">
        <ToolbarButton
          label="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <BoldIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <ItalicIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2Icon />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3Icon />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 4"
          active={editor.isActive('heading', { level: 4 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
        >
          <Heading4Icon />
        </ToolbarButton>
        <ToolbarButton
          label="Bulleted list"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <ListIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrderedIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Link"
          active={editor.isActive('link') || linkOpen}
          onClick={() => setLinkOpen((open) => !open)}
        >
          <LinkIcon />
        </ToolbarButton>
        {blocks.includes(RichTextBlockKind.Image) ? (
          <ToolbarButton label="Insert image" onClick={() => insert(RichTextBlockKind.Image)}>
            <ImageIcon />
          </ToolbarButton>
        ) : null}
        {blocks.includes(RichTextBlockKind.Quote) ? (
          <ToolbarButton label="Insert quote" onClick={() => insert(RichTextBlockKind.Quote)}>
            <QuoteIcon />
          </ToolbarButton>
        ) : null}
        {blocks.includes(RichTextBlockKind.Card) ? (
          <ToolbarButton label="Insert card" onClick={() => insert(RichTextBlockKind.Card)}>
            <LayoutPanelLeftIcon />
          </ToolbarButton>
        ) : null}
        <ToolbarButton label="Undo" onClick={() => editor.chain().focus().undo().run()}>
          <Undo2Icon />
        </ToolbarButton>
        <ToolbarButton label="Redo" onClick={() => editor.chain().focus().redo().run()}>
          <Redo2Icon />
        </ToolbarButton>
      </div>
      {linkOpen ? <LinkPanel editor={editor} onClose={() => setLinkOpen(false)} /> : null}
    </div>
  );
}

function RichTextInput({
  id,
  label,
  value,
  blocks,
  onChange,
  onBlur,
  readOnly,
}: {
  id: string;
  label: string;
  value: RichTextDoc;
  blocks: readonly RichTextBlockKind[];
  onChange: (doc: RichTextDoc) => void;
  onBlur: () => void;
  readOnly: boolean;
}) {
  const extensions = useMemo(() => buildExtensions(blocks), [blocks]);
  const editor = useTiptap({
    extensions,
    content: value ?? EMPTY_RICH_TEXT,
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id,
        'aria-label': label,
        role: 'textbox',
        'aria-multiline': 'true',
        class:
          'prose-admin min-h-32 px-3 py-2 text-sm outline-none [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_h4]:font-medium [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_a]:text-primary [&_a]:underline [&_p]:my-1',
      },
    },
    onUpdate: ({ editor: instance }) => onChange(instance.getJSON() as RichTextDoc),
    onBlur: () => onBlur(),
  });

  // Sync external resets (Discard, revision restore) into the editor.
  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    if (current !== JSON.stringify(value))
      editor.commands.setContent(value ?? EMPTY_RICH_TEXT, { emitUpdate: false });
  }, [editor, value]);

  return (
    <div className="rounded-md border focus-within:ring-2 focus-within:ring-ring/50">
      {editor && !readOnly ? <Toolbar editor={editor} blocks={blocks} /> : null}
      <EditorContent editor={editor} />
    </div>
  );
}

export function RichTextControl({
  name,
  field,
  label,
  contentPath,
}: FieldControlProps<RichTextField>) {
  const { readOnly } = useEditor();
  const id = controlId(name);
  return (
    <FieldShell
      id={id}
      name={name}
      label={label}
      help={field.help}
      required={field.required}
      shared={!field.localized}
      contentPath={contentPath}
    >
      <Controller
        name={name}
        render={({ field: control }) => (
          <RichTextInput
            id={id}
            label={label}
            value={control.value as RichTextDoc}
            blocks={field.blocks ?? NO_BLOCKS}
            onChange={control.onChange}
            onBlur={control.onBlur}
            readOnly={readOnly}
          />
        )}
      />
    </FieldShell>
  );
}
