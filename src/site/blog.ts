/**
 * Insights (the blog): data helpers shared by the list and the article page. The authors live in the
 * "Authors" global, the categories in the "Categories" global; an article stores the key of its author.
 */
import type { SiteCollectionItem } from '@/core/collections/loader';
import type { ResolvedImage } from '@/core/content/define';
import { getGlobalContent } from '@/core/content/loader';
import { richTextToPlainText, type RichTextDoc } from '@/core/content/rich-text';

const WORDS_PER_MINUTE = 200;

export interface BlogAuthor {
  readonly key: string;
  readonly name: string;
  readonly role: string;
  readonly bio: string;
  readonly photo: ResolvedImage | null;
}

/** What a card needs (plain data, so the list can be a client component). */
export interface PostCardData {
  readonly slug: string;
  readonly href: string;
  readonly title: string;
  readonly category: string;
  readonly categoryLabel: string;
  readonly minutes: number;
  readonly author: { readonly name: string; readonly photo: ResolvedImage | null } | null;
  readonly cover: ResolvedImage | null;
}

/** Reading time in whole minutes, at least one. */
export function readingMinutes(body: RichTextDoc): number {
  const words = richTextToPlainText(body).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** A category of the blog: its key (the address `#key`) and the name shown to readers. */
export interface BlogCategory {
  readonly value: string;
  readonly label: string;
}

/** The categories, in the order of the tabs. */
export async function getBlogCategories(locale: string): Promise<readonly BlogCategory[]> {
  const { categories } = await getGlobalContent('blog-categories', locale);
  return categories.items.map((item) => ({ value: item._key, label: item.name }));
}

export function categoryLabel(categories: readonly BlogCategory[], value: string): string {
  return categories.find((category) => category.value === value)?.label ?? value;
}

/** The authors by key. */
export async function getBlogAuthors(locale: string): Promise<ReadonlyMap<string, BlogAuthor>> {
  const { authors } = await getGlobalContent('authors', locale);
  return new Map(
    authors.people.map((person) => [
      person._key,
      {
        key: person._key,
        name: person.name,
        role: person.role,
        bio: person.bio,
        photo: person.photo,
      },
    ]),
  );
}

export function toPostCard(
  item: SiteCollectionItem<'insights'>,
  authors: ReadonlyMap<string, BlogAuthor>,
  categories: readonly BlogCategory[],
): PostCardData {
  const { title, category, author, cover, body } = item.content;
  const person = authors.get(author);
  return {
    slug: item.slug,
    href: item.href,
    title,
    category,
    categoryLabel: categoryLabel(categories, category),
    minutes: readingMinutes(body),
    author: person ? { name: person.name, photo: person.photo } : null,
    cover,
  };
}
