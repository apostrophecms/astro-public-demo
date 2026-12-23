import { test, expect } from '@playwright/test';
import { env } from './env.mjs';

const buttonText = 'Smoke test button';
const editedText = 'Edited smoke test button';
const buttonUrl = 'https://example.com/smoke-test';

// Resolves with the response to the next request that re-renders a widget
// through Astro, which apostrophe-astro proxies to Apostrophe's render-widget
// route while an editor edits a page
function renderWidget(page) {
  return page.waitForResponse(response =>
    response.url().includes('/api/v1/@apostrophecms/area/render-widget') &&
    response.request().method() === 'POST'
  );
}

// Resolves with the response to the next save of the page's draft. The
// editor saves a change to the draft shortly after it is rendered, and
// publishing before that publishes the draft without it
function draftSaved(page) {
  return page.waitForResponse(response =>
    /\/api\/v1\/@apostrophecms\/page\/[^/?]+:draft\?/.test(response.url()) &&
    response.request().method() === 'PATCH'
  );
}

test('a visitor sees the home page; an admin logs in, adds and edits a widget, and publishes', async ({ page, browser }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error));

  // A visitor, not logged in
  const response = await page.goto('/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-apos-test="adminBar"]')).toHaveCount(0);

  // Log in
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Username' }).fill(env.username);
  await page.getByRole('textbox', { name: 'Password' }).fill(env.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.locator('[data-apos-test="adminBar"]')).toBeVisible();

  // Edit the home page: add a button widget, which Astro renders
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.locator('main').getByRole('button', { name: 'Add Content' }).click();
  await page
    .locator('.apos-area-menu--expanded button.apos-widget')
    .filter({ hasText: 'Add a button that links to a page or URL' })
    .click();

  const editor = page.locator('[data-apos-modal-inner]').last();
  await editor.getByRole('textbox', { name: 'Link Text' }).fill(buttonText);
  await editor.getByRole('combobox', { name: 'Link Type' }).selectOption({ label: 'Custom URL' });
  await editor.getByRole('textbox', { name: 'URL for custom link' }).fill(buttonUrl);
  const rendered = renderWidget(page);
  const saved = draftSaved(page);
  await editor.getByRole('button', { name: 'Save' }).click();
  expect((await rendered).status()).toBe(200);
  expect((await saved).status()).toBe(200);

  const button = page.locator('main').getByRole('link', { name: buttonText });
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('href', buttonUrl);

  // Edit the widget again: Astro renders the change
  const widget = page.locator('[data-apos-test="widget:button"]');
  await widget.hover();
  await widget.getByRole('toolbar').getByRole('button', { name: 'Edit', exact: true }).click();
  await editor.getByRole('textbox', { name: 'Link Text' }).fill(editedText);
  const rerendered = renderWidget(page);
  const resaved = draftSaved(page);
  await editor.getByRole('button', { name: 'Save' }).click();
  expect((await rerendered).status()).toBe(200);
  expect((await resaved).status()).toBe(200);
  await expect(page.locator('main').getByRole('link', { name: editedText })).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: buttonText, exact: true })).toHaveCount(0);

  // Publish
  const publish = page.locator('[data-apos-test="adminBar"]').getByRole('button', { name: 'Update' });
  await expect(publish).toBeEnabled();
  await publish.click();
  await expect(publish).toBeDisabled();

  // A new visitor sees the published button
  const visitor = await browser.newPage();
  await visitor.goto('/');
  const published = visitor.locator('main').getByRole('link', { name: editedText });
  await expect(published).toBeVisible();
  await expect(published).toHaveAttribute('href', buttonUrl);
  await visitor.close();

  expect(pageErrors).toEqual([]);
});
