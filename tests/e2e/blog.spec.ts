import { expect, test } from './support/test';

const ARTICLE = '/insights/when-the-water-rises';

test.describe('Insights (blog)', () => {
  test('the list: title, category tabs, the article card, an empty category', async ({ page }) => {
    await page.goto('/insights');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Insights');

    const tabs = page
      .getByRole('tablist', { name: 'Filter articles by category' })
      .getByRole('tab');
    await expect(tabs).toHaveText([
      'All categories',
      'SaaS',
      'Product design',
      'AI in product',
      'Web design',
    ]);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');

    // One list, newest first: category · reading time · author, then the title, all one link.
    const card = page.locator('.post').first();
    await expect(card.locator('.bl-meta__cat')).toHaveText('AI in product');
    await expect(card.locator('.bl-meta__time')).toHaveText(/^\d+ min read$/);
    await expect(card.locator('.bl-meta__by')).toContainText('Vlad Kyrieiev');
    await expect(card.getByRole('link', { name: /When the water rises/ })).toHaveAttribute(
      'href',
      ARTICLE,
    );
    // Nothing to load more yet.
    await expect(page.getByRole('button', { name: 'Load more' })).toBeHidden();

    await page.waitForLoadState('networkidle');
    await page.getByRole('tab', { name: 'SaaS' }).click();
    await expect(page.getByText('No articles in this category yet.')).toBeVisible();
    await expect(page).toHaveURL(/#saas$/);
    await page.getByRole('tab', { name: 'AI in product' }).click();
    await expect(page.locator('.post:visible')).toHaveCount(1);
  });

  test('a category in the address opens that tab', async ({ page }) => {
    await page.goto('/insights#ai');
    await expect(page.getByRole('tab', { name: 'AI in product' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('the article: head, picture, contents, blocks, keywords, structured data', async ({
    page,
  }) => {
    await page.goto(ARTICLE);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('When the water rises');
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link', { name: 'Insights' })).toHaveAttribute(
      'href',
      '/insights',
    );

    // Category, reading time, author and date sit above the picture; the picture is as wide as the article block.
    const head = page.locator('.ar-head');
    await expect(head.locator('.bl-meta__cat')).toHaveText('AI in product');
    await expect(head.locator('.byline__name')).toHaveText('Vlad Kyrieiev');
    await expect(head.locator('time')).toHaveAttribute('datetime', /^2026-11-30/);
    const headBox = await head.boundingBox();
    const heroBox = await page.locator('.ar-hero__media').boundingBox();
    expect(Math.abs((headBox?.width ?? 0) - (heroBox?.width ?? -1))).toBeLessThan(2);
    const bodyBox = await page.locator('.ar-body').boundingBox();
    expect(bodyBox?.width).toBeLessThanOrEqual(800);

    // Table of contents: the H2 headings, anchors that exist.
    const toc = page.getByRole('complementary', { name: 'Contents' });
    const links = toc.getByRole('link');
    await expect(links).toHaveCount(5);
    const first = links.first();
    const id = (await first.getAttribute('href'))!.slice(1);
    await expect(page.locator(`h2[id="${id}"]`)).toHaveCount(1);
    await first.click();
    await expect(first).toHaveAttribute('aria-current', 'true');

    // Article blocks: two pictures with captions, a quote, two cards to the services.
    await expect(page.locator('.ar-fig')).toHaveCount(2);
    await expect(page.locator('.ar-fig figcaption').first()).toContainText('Source: USDA');
    await expect(page.locator('.ar-quote .ar-quote__name')).toHaveText('Vlad Kyrieiev');
    const cards = page.locator('a.ar-ref');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toHaveAttribute('href', '/services/saas');
    await expect(cards.first().locator('.ar-ref__kind')).toHaveText('Service');

    // About the author: filled from the author chosen in the article (photo and text), not part of the text.
    const bio = page.locator('.ar-bio');
    await expect(bio).toHaveCount(1);
    await expect(bio.locator('strong')).toHaveText('Vlad Kyrieiev');
    await expect(bio).toContainText('UX Architect and Partner at K&Z Design');
    await expect(bio.locator('img')).toHaveCount(1);
    await expect(page.locator('.ar-body > p', { hasText: 'is a UX Architect' })).toHaveCount(0);

    // Keywords: two rows and "Show more".
    await page.waitForLoadState('networkidle');
    const more = page.getByRole('button', { name: 'Show more' });
    await expect(more).toBeVisible();
    await more.click();
    await expect(page.getByRole('button', { name: 'Show less' })).toBeVisible();

    // The article is structured data for search engines.
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join('\n')).toContain('BlogPosting');
  });

  test('the menu and the footer lead to Insights', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', {
        name: 'Insights',
      }),
    ).toHaveAttribute('href', '/insights');
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'Insights' }),
    ).toHaveAttribute('href', '/insights');
  });
});
