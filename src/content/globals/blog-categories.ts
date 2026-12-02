/**
 * GLOBAL: categories of the blog. One list for the whole site: an article picks its category from it
 * (Insights → Category dropdown, "Add new" there adds a category here). The same list makes the tabs
 * of the Insights page and the category on every card. Edited in Pages → Blog & lists → Categories.
 */
import { defineSection } from '@/core/content/define';
import { f } from '@/core/content/fields';
import { defineGlobal } from '@/core/content/global';

/** Where the article field "Category" finds its list (`f.reference` of the blog collection). */
export const CATEGORIES_SOURCE = {
  global: 'blog-categories',
  section: 'categories',
  list: 'items',
} as const;

export const blogCategoriesGlobal = defineGlobal({
  id: 'blog-categories',
  label: 'Categories',
  adminGroup: 'Blog & lists',
  sections: [
    defineSection({
      id: 'categories',
      label: 'Categories',
      description:
        'Topics of the articles: the tabs on the Insights page and the label on every card. The order here is the order of the tabs.',
      fields: {
        items: f.list({
          label: 'Categories',
          itemLabelField: 'name',
          of: {
            name: f.text({ label: 'Name', required: true, max: 40 }),
          },
        }),
      },
    }),
  ],
  seed: {
    en: {
      categories: {
        items: [
          { _key: 'saas', name: 'SaaS' },
          { _key: 'product-design', name: 'Product design' },
          { _key: 'ai', name: 'AI in product' },
          { _key: 'web-design', name: 'Web design' },
        ],
      },
    },
  },
});
