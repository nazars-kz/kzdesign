/**
 * GLOBAL: authors of the blog. One list for the whole site: an article picks its author from it
 * (Insights → Author dropdown, "Add new" there adds a person here). Edited in Pages → Site-wide.
 */
import { defineSection } from '@/core/content/define';
import { f } from '@/core/content/fields';
import { defineGlobal } from '@/core/content/global';

/** Where the article field "Author" finds its list (`f.reference` of the blog collection). */
export const AUTHORS_SOURCE = { global: 'authors', section: 'authors', list: 'people' } as const;

export const authorsGlobal = defineGlobal({
  id: 'authors',
  label: 'Blog authors',
  sections: [
    defineSection({
      id: 'authors',
      label: 'Authors',
      description: 'People who write the articles. Shown under the article title and on its cards.',
      fields: {
        people: f.list({
          label: 'People',
          localized: false,
          itemLabelField: 'name',
          of: {
            photo: f.image({
              label: 'Photo',
              localized: false,
              recommendedSize: '256×256, square',
            }),
            name: f.text({ label: 'Name', required: true, max: 60 }),
            role: f.text({ label: 'Position', max: 80, help: 'E.g. “UX Architect and Partner”.' }),
          },
        }),
      },
    }),
  ],
  seed: {
    en: {
      authors: {
        people: [
          {
            _key: 'vlad',
            photo: { asset: 'service-founder-vlad.webp', alt: 'Vlad Kyrieiev' },
            name: 'Vlad Kyrieiev',
            role: 'UX Architect and Partner',
          },
          {
            _key: 'nick',
            photo: { asset: 'service-founder-nick.webp', alt: 'Nick Zhurenko' },
            name: 'Nick Zhurenko',
            role: 'Head of Design and Partner',
          },
        ],
      },
    },
  },
});
