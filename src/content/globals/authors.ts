/**
 * GLOBAL: authors of the blog. One list for the whole site: an article picks its author from it
 * (Insights → Author dropdown, "Add new" there adds a person here). Edited in Pages → Blog & lists → Authors.
 * The "about the author" text and photo are shown under each of their articles.
 */
import { defineSection } from '@/core/content/define';
import { f } from '@/core/content/fields';
import { defineGlobal } from '@/core/content/global';

/** Where the article field "Author" finds its list (`f.reference` of the blog collection). */
export const AUTHORS_SOURCE = { global: 'authors', section: 'authors', list: 'people' } as const;

export const authorsGlobal = defineGlobal({
  id: 'authors',
  label: 'Authors',
  adminGroup: 'Blog & lists',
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
            bio: f.textarea({
              label: 'About the author',
              max: 500,
              rows: 4,
              help: 'Shown under every article of this person, next to the photo.',
            }),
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
            bio: 'Vlad Kyrieiev is a UX Architect and Partner at K&Z Design. He is a design entrepreneur with 12+ years of experience solving complex UX problems, and was previously Head of Design at a US-based ERP product company.',
          },
          {
            _key: 'nick',
            photo: { asset: 'service-founder-nick.webp', alt: 'Nick Zhurenko' },
            name: 'Nick Zhurenko',
            role: 'Head of Design and Partner',
            bio: 'Nick Zhurenko is Head of Design and Partner at K&Z Design. He is a design leader, lecturer and coach with 12+ years in the field, and was previously Head of Design at a US-based CRM development company.',
          },
        ],
      },
    },
  },
});
