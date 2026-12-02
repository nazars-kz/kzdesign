import { expect, test } from './support/test';

import { admin, adminRe } from './support/admin';
import { login } from './support/auth';
import { E2E_ADMIN } from './support/users';

test.describe('Insights in the admin', () => {
  test('authors and categories are listed under "Blog & lists"', async ({ page }) => {
    await login(page, E2E_ADMIN);
    await page.goto(admin('/pages/collections/insights'));
    const nav = page.getByRole('navigation', { name: 'Pages' });
    const lists = nav.getByRole('region', { name: 'Blog & lists' });
    await expect(lists.getByRole('link', { name: 'Authors' })).toBeVisible();
    await expect(lists.getByRole('link', { name: 'Categories' })).toBeVisible();
  });

  test('an article has author and category dropdowns with "Add new" and an editor with article blocks', async ({
    page,
  }) => {
    await login(page, E2E_ADMIN);
    await page.goto(admin('/pages/collections/insights'));
    await page
      .getByRole('link', { name: /When the water rises/ })
      .first()
      .click();
    await expect(page).toHaveURL(adminRe(String.raw`/pages/collections/insights/`));
    await expect(page.locator('form[data-hydrated]')).toBeVisible();

    // The author is chosen from the list of authors.
    const author = page.locator('select', {
      has: page.locator('option', { hasText: 'Vlad Kyrieiev' }),
    });
    await expect(author.locator('option', { hasText: 'Nick Zhurenko' })).toHaveCount(1);
    await expect(author).toHaveValue('vlad');

    // A new author is added without leaving the article, and is chosen right away.
    const name = `E2E Author ${Date.now()}`;
    await author
      .locator('xpath=ancestor::div[.//button[normalize-space()="Add new"]][1]')
      .getByRole('button', { name: 'Add new' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Add new' });
    await dialog.getByLabel('Name').fill(name);
    await dialog.getByLabel('Position').fill('Guest writer');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(author.locator('option:checked')).toHaveText(name);

    // The category works the same way: a new one is typed in a popup and chosen at once.
    const category = page.locator('select', {
      has: page.locator('option', { hasText: 'Product design' }),
    });
    await expect(category).toHaveValue('ai');
    const categoryName = `E2E Category ${Date.now()}`;
    await category
      .locator('xpath=ancestor::div[.//button[normalize-space()="Add new"]][1]')
      .getByRole('button', { name: 'Add new' })
      .click();
    const categoryDialog = page.getByRole('dialog', { name: 'Add new' });
    await categoryDialog.getByLabel('Name').fill(categoryName);
    await categoryDialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(categoryDialog).toBeHidden();
    await expect(category.locator('option:checked')).toHaveText(categoryName);

    // The article field offers the blocks; the existing ones show their edit forms in the text.
    const toolbar = page.getByRole('toolbar', { name: 'Formatting' });
    for (const label of ['Insert image', 'Insert quote', 'Insert card', 'Link']) {
      await expect(toolbar.getByRole('button', { name: label })).toBeVisible();
    }
    await expect(page.getByText('Where the card leads')).toHaveCount(2);

    // The toolbar stays in view while a long article scrolls.
    await toolbar.scrollIntoViewIfNeeded();
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 1500);
    await expect
      .poll(async () => (await toolbar.boundingBox())?.y ?? -1000, { timeout: 5000 })
      .toBeGreaterThanOrEqual(0);
    await expect(toolbar.getByRole('button', { name: 'Bold' })).toBeInViewport();

    // A card leads to a page chosen from the site's pages; its title follows the choice.
    await page.getByRole('textbox', { name: 'Article' }).click();
    await toolbar.getByRole('button', { name: 'Insert card' }).click();
    const card = page
      .locator('[data-node-view-wrapper]', { hasText: 'Where the card leads' })
      .last();
    const destination = card.locator('select[id$="-href"]');
    await expect(destination.locator('option', { hasText: 'Websites' })).toHaveCount(1);
    await destination.selectOption('/services/web');
    await expect(card.locator('input[id$="-title"]')).toHaveValue('Websites');

    // The link panel lists the pages too.
    await toolbar.getByRole('button', { name: 'Link' }).click();
    await expect(page.getByText('A page of this site')).toBeVisible();
  });
});
