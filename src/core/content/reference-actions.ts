'use server';

import { updateTag } from 'next/cache';
import { z } from 'zod';

import { registry } from '@/content';
import { ActionErrorCode, fail, ok, type ActionResult } from '@/core/actions/result';
import { GuardError, runAction } from '@/core/actions/run';
import { Permission } from '@/core/auth/permissions';
import { assertPermission } from '@/core/auth/server/session';
import { getDb } from '@/core/db/client';
import { AuditAction, writeAudit } from '@/core/security/audit';
import { readSiteSettings } from '@/core/settings/repository';
import { feedsSiteState, markSiteStateChanged } from '@/core/site-gate/state-version';

import type { SectionDefinition } from './define';
import { resolveDocument } from './document';
import { validateDocumentInput } from './document-validation';
import { DocumentKind } from './document-target';
import { loadValues } from './editor';
import {
  type AnyField,
  FieldKind,
  type ListField,
  newListItemKey,
  type ReferenceSource,
  type ScalarField,
} from './fields';
import { saveDocument } from './save';
import { slugify, uniqueSlug } from './slug';
import { fieldSchema } from './validation';
import type { ContentRecord, JsonRecord } from './values';

/**
 * Server side of the "choose from a list, or add a new one" field (`f.reference`): the list
 * is a list field of a global. Only lists a registered reference field points at can be read
 * or extended, so the actions cannot be used on any other content.
 */

const sourceSchema = z.object({
  global: z.string().min(1).max(64),
  section: z.string().min(1).max(64),
  list: z.string().min(1).max(64),
});

/** Item fields an editor can fill in the "Add new" dialog. */
const CREATABLE_KINDS: ReadonlySet<FieldKind> = new Set([
  FieldKind.Text,
  FieldKind.Textarea,
  FieldKind.Email,
  FieldKind.Image,
]);

export interface ReferenceOption {
  readonly key: string;
  readonly label: string;
}
export interface ReferenceChoices {
  readonly options: readonly ReferenceOption[];
  /** Fields of the "Add new" form, in order. */
  readonly itemFields: Readonly<Record<string, ScalarField>>;
  readonly labelField: string;
}

function referenceFieldsOf(sections: readonly SectionDefinition[]): AnyField[] {
  return sections.flatMap((section) => Object.values(section.fields));
}

interface DeclaredReference {
  readonly source: ReferenceSource;
  readonly labelField: string;
  /** Item field the new item's key is made from (a readable key, e.g. "product-design"). */
  readonly keyFrom?: string;
}

/** Every reference field of the registered content (for the allow-list). */
function declaredReferences(): DeclaredReference[] {
  const sections: SectionDefinition[] = [
    ...registry.pages.flatMap((page) => [...page.sections]),
    ...registry.globals.flatMap((global) => [...global.sections]),
    ...registry.collections.flatMap((collection) => [...collection.schema.sections]),
    ...registry.sharedSections.flatMap((shared) => [...shared.schema.sections]),
  ];
  const found: DeclaredReference[] = [];
  for (const field of referenceFieldsOf(sections)) {
    if (field.kind === FieldKind.Reference)
      found.push({ source: field.source, labelField: field.labelField, keyFrom: field.keyFrom });
  }
  return found;
}

async function resolveList(input: unknown) {
  const source = sourceSchema.parse(input);
  const declared = declaredReferences().find(
    (candidate) =>
      candidate.source.global === source.global &&
      candidate.source.section === source.section &&
      candidate.source.list === source.list,
  );
  if (!declared) throw new GuardError('Unknown list.', ActionErrorCode.NotFound);
  const document = await resolveDocument({ kind: DocumentKind.Global, id: source.global });
  const field = document?.schema.sections.find((section) => section.id === source.section)?.fields[
    source.list
  ];
  if (!document || !field || field.kind !== FieldKind.List || field.scalar)
    throw new GuardError('Unknown list.', ActionErrorCode.NotFound);
  return { source, document, field, labelField: declared.labelField, keyFrom: declared.keyFrom };
}

function optionsOf(content: ContentRecord, source: ReferenceSource, labelField: string) {
  const items = content[source.section]?.[source.list];
  return (Array.isArray(items) ? items : []).flatMap((item: unknown): ReferenceOption[] => {
    const record = item as JsonRecord;
    if (typeof record?._key !== 'string') return [];
    const label = record[labelField];
    return [{ key: record._key, label: typeof label === 'string' && label ? label : record._key }];
  });
}

function creatableFields(field: ListField): Record<string, ScalarField> {
  return Object.fromEntries(
    Object.entries(field.of).filter(([, child]) => CREATABLE_KINDS.has(child.kind)),
  );
}

/** The items of the list, and the fields of the "Add new" form. */
export async function listReferenceChoicesAction(
  input: unknown,
): Promise<ActionResult<ReferenceChoices>> {
  return runAction(async () => {
    await assertPermission(Permission.PagesView);
    const { source, document, field, labelField } = await resolveList(input);
    const db = await getDb();
    const { general } = await readSiteSettings(db);
    const { content } = await loadValues(
      db,
      document.schema,
      document.store,
      document.key,
      general.defaultLocale,
      general.defaultLocale,
    );
    return ok({
      options: optionsOf(content, source, labelField),
      itemFields: creatableFields(field),
      labelField,
    });
  });
}

const addInputSchema = z.object({
  source: sourceSchema,
  values: z.record(z.string(), z.unknown()),
});

/** Adds an item to the list (saved like any edit of the global) and returns it. */
export async function addReferenceItemAction(
  input: unknown,
): Promise<ActionResult<ReferenceOption>> {
  return runAction(async () => {
    const user = await assertPermission(Permission.PagesEdit);
    const data = addInputSchema.parse(input);
    const { source, document, field, labelField, keyFrom } = await resolveList(data.source);
    const editable = creatableFields(field);

    // Validate only the new item against the list's item fields.
    const item: JsonRecord = { _key: newListItemKey() };
    const fieldErrors: Record<string, string[]> = {};
    for (const [key, child] of Object.entries(field.of)) {
      if (!(key in editable)) {
        item[key] = child.defaultValue;
        continue;
      }
      const result = fieldSchema(child).safeParse(data.values[key] ?? child.defaultValue);
      if (result.success) item[key] = result.data;
      else fieldErrors[key] = result.error.issues.map((issue) => issue.message);
    }
    if (Object.keys(fieldErrors).length > 0)
      return fail('Please fix the highlighted fields.', ActionErrorCode.Validation, fieldErrors);

    const db = await getDb();
    const { general } = await readSiteSettings(db);
    const locale = general.defaultLocale;
    const loaded = await loadValues(
      db,
      document.schema,
      document.store,
      document.key,
      locale,
      locale,
    );
    const existing = loaded.content[source.section]?.[source.list];
    if (keyFrom) {
      const taken = new Set(
        (Array.isArray(existing) ? existing : []).flatMap((entry: unknown) => {
          const key = (entry as JsonRecord | null)?._key;
          return typeof key === 'string' ? [key] : [];
        }),
      );
      item._key = uniqueSlug(slugify(String(item[keyFrom] ?? '')), taken);
    }
    const content: ContentRecord = {
      ...loaded.content,
      [source.section]: {
        ...loaded.content[source.section],
        [source.list]: [...(Array.isArray(existing) ? existing : []), item],
      },
    };
    const validated = validateDocumentInput(document, content, undefined);
    if ('fieldErrors' in validated)
      return fail(
        'The list has items that need fixing first. Open Site-wide and save it there.',
        ActionErrorCode.Validation,
      );

    const result = await saveDocument(db, document, {
      locale,
      content: validated.data.content,
      seo: validated.data.seo,
      versions: { ...loaded.versions, seo: 0 },
      author: { id: user.id, name: user.name },
    });
    await writeAudit(db, {
      action: AuditAction.ContentSave,
      actor: { id: user.id, email: user.email },
      target: document.auditTarget(locale),
      summary: { ...result.changed, added: String(item._key) },
    });
    const tags = document.tagsToInvalidate(locale, result.changed);
    for (const tag of tags) updateTag(tag);
    if (tags.some(feedsSiteState)) await markSiteStateChanged();

    const label = item[labelField];
    return ok({
      key: String(item._key),
      label: typeof label === 'string' && label ? label : String(item._key),
    });
  });
}
