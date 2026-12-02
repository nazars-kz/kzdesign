/**
 * PROJECT: content registry. Every page of the public site, every collection,
 * global and form is listed here; the admin, sitemap and content checks are built
 * from it. See docs/CONTENT_SCHEMA.md.
 */
import { createRegistry } from '@/core/content/registry';

import { casePages } from './cases';
import { blog } from './collections/blog';
import { services } from './collections/services';
import { bookingForm } from './forms/booking';
import { contactForm } from './forms/contact';
import { authorsGlobal } from './globals/authors';
import { blogCategoriesGlobal } from './globals/blog-categories';
import { siteGlobals } from './globals/site';
import { aboutPage } from './pages/about';
import { approachPage } from './pages/approach';
import { contactUsPage } from './pages/contact-us';
import { casesPage } from './pages/cases';
import { homePage } from './pages/home';
import { insightsPage } from './pages/insights';
import { legalPages } from './pages/legal';
import { reviewsPage } from './pages/reviews';
import { servicesPage } from './pages/services';
import { contactShared } from './shared/contact';
import { industriesShared } from './shared/industries';
import { partnersShared } from './shared/partners';
import { relatedCasesShared } from './shared/related-cases';
import { testimonialsShared } from './shared/testimonials';
import { uniquenessShared } from './shared/uniqueness';

export const registry = createRegistry({
  pages: [
    homePage,
    aboutPage,
    approachPage,
    casesPage,
    servicesPage,
    reviewsPage,
    insightsPage,
    contactUsPage,
    ...legalPages,
    ...casePages,
  ],
  collections: [services, blog],
  globals: [siteGlobals, authorsGlobal, blogCategoriesGlobal],
  forms: [contactForm, bookingForm],
  sharedSections: [
    uniquenessShared,
    testimonialsShared,
    partnersShared,
    industriesShared,
    relatedCasesShared,
    contactShared,
  ],
});
