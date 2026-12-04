import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';

test.describe('cases', () => {
  test('lists cases, filters through the URL and passes axe', async ({ page }) => {
    await page.goto('/cases?as=Ada');
    const table = page.getByRole('table', { name: 'Cases' });
    await expect(table.getByRole('link', { name: 'CASE-1001' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('textbox', { name: 'Search' }).fill('freight');
    await expect(page).toHaveURL(/q=freight/);
    await expect(table.getByRole('row')).toHaveCount(2);
    await expect(table.getByRole('link', { name: 'CASE-1012' })).toBeVisible();
  });

  test('edits case details behind a lock and guards unsaved changes', async ({ page }) => {
    await page.goto('/cases/CASE-1005?as=Ada');
    await expect(page.getByRole('textbox', { name: 'Title' })).toHaveAttribute('readonly');

    await page.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByText('You are editing CASE-1005')).toBeVisible();
    await expectNoA11yViolations(page);

    const title = page.getByRole('textbox', { name: 'Title' });
    await title.fill('Lease termination notice, revised');
    await page.getByRole('link', { name: 'Cases' }).first().click();

    const prompt = page.getByRole('dialog', { name: 'Discard unsaved changes?' });
    await expect(prompt).toBeVisible();
    await prompt.getByRole('button', { name: 'Keep editing' }).click();
    await expect(prompt).toBeHidden();
    await expect(title).toHaveValue('Lease termination notice, revised');

    await page.keyboard.press('Control+s');
    await expect(page.getByText('Case saved')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lease termination notice, revised');
  });

  test('shows field errors from validation', async ({ page }) => {
    await page.goto('/cases/CASE-1007?as=Ada');
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Title' }).fill('ab');
    await page.getByRole('button', { name: 'Save details' }).click();
    await expect(page.getByText('Title must be at least 3 characters')).toBeVisible();
  });
});
