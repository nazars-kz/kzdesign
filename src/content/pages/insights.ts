/**
 * PAGE: Insights (/insights), the blog list. The articles are the "Insights" collection; this page
 * holds the title above the list. The category tabs and the "Load more" button texts are interface
 * texts (namespace `blog`). Design: design/blog/index.html (local prototype).
 */
import { definePage, defineSection } from '@/core/content/define';
import { f } from '@/core/content/fields';

import { contactShared } from '../shared/contact';
import { useShared } from '@/core/content/shared-section';

export const insightsPage = definePage({
  id: 'insights',
  path: '/insights',
  label: 'Insights',
  parent: null,
  uiTexts: ['blog'],
  seo: {
    title: 'Insights: UX, SaaS, AI and web design articles | K&Z Design',
    description:
      'Articles on SaaS, product design, AI in product and web design from the K&Z Design team: practical notes from 11+ years of designing digital products.',
  },
  sections: [
    defineSection({
      id: 'hero',
      label: 'Top of the page',
      fields: { title: f.text({ label: 'Title (H1)', required: true, max: 60 }) },
    }),
    useShared(contactShared),
  ],
  seed: {
    en: { hero: { title: 'Insights' } },
  },
});
