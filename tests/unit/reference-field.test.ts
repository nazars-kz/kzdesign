import { describe, expect, it } from 'vitest';

import { definePage, defineSection } from '@/core/content/define';
import { f, FieldKind } from '@/core/content/fields';
import { fieldSchema, pageContentSchema } from '@/core/content/validation';

const authors = { global: 'authors', section: 'authors', list: 'people' } as const;

describe('reference field (choose from a list kept in a global)', () => {
  it('is shared across languages by default and remembers where its list lives', () => {
    const field = f.reference({ label: 'Author', source: authors, labelField: 'name' });
    expect(field.kind).toBe(FieldKind.Reference);
    expect(field.localized).toBe(false);
    expect(field.defaultValue).toBe('');
    expect(field.source).toEqual(authors);
    expect(f.reference({ source: authors, labelField: 'name', localized: true }).localized).toBe(
      true,
    );
  });

  it('can ask for a readable key made from another field of the new item', () => {
    expect(f.reference({ source: authors, labelField: 'name' }).keyFrom).toBeUndefined();
    expect(f.reference({ source: authors, labelField: 'name', keyFrom: 'name' }).keyFrom).toBe(
      'name',
    );
  });

  it('accepts an item key, and an empty value only when it is not required', () => {
    const optional = fieldSchema(f.reference({ source: authors, labelField: 'name' }));
    const required = fieldSchema(
      f.reference({ source: authors, labelField: 'name', required: true }),
    );
    expect(optional.safeParse('a1b2c3d4').success).toBe(true);
    expect(optional.safeParse('').success).toBe(true);
    expect(required.safeParse('a1b2c3d4').success).toBe(true);
    expect(required.safeParse('').success).toBe(false);
    expect(required.safeParse('x'.repeat(65)).success).toBe(false);
    expect(required.safeParse(42).success).toBe(false);
  });

  it('works as a field of a page', () => {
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
          fields: { author: f.reference({ source: authors, labelField: 'name', required: true }) },
        }),
      ],
    });
    expect(pageContentSchema(page).safeParse({ main: { author: 'a1b2c3d4' } }).success).toBe(true);
    expect(pageContentSchema(page).safeParse({ main: { author: '' } }).success).toBe(false);
  });
});
