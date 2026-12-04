import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';

test('a second user is locked out until the first user leaves', async ({ browser }) => {
  const adaContext = await browser.newContext();
  const graceContext = await browser.newContext();
  const ada = await adaContext.newPage();
  const grace = await graceContext.newPage();

  await ada.goto('/cases/CASE-1003?as=Ada');
  await ada.getByRole('button', { name: 'Edit' }).click();
  await expect(ada.getByRole('button', { name: 'Done editing' })).toBeVisible();

  await grace.goto('/cases/CASE-1003?as=Grace');
  await expect(grace.getByText('Ada is editing CASE-1003')).toBeVisible();
  await expect(grace.getByRole('button', { name: 'Edit' })).toBeDisabled();

  await adaContext.close();

  await expect(grace.getByText('Ada is editing CASE-1003')).toBeHidden();
  await grace.getByRole('button', { name: 'Edit' }).click();
  await expect(grace.getByText('You are editing CASE-1003')).toBeVisible();
  await graceContext.close();
});

test('the parties grid enforces the share total and saves a changeset', async ({ page }) => {
  await page.goto('/cases/CASE-1011/parties?as=Ada');
  await page.getByRole('button', { name: 'Edit' }).click();
  const grid = page.getByRole('table', { name: 'Parties for CASE-1011' });
  await expect(grid.getByRole('textbox', { name: 'Name, row 1' })).toHaveValue('Dana Whitfield');
  await expectNoA11yViolations(page);

  await grid.getByRole('spinbutton', { name: 'Share %, row 2' }).fill('30');
  await page.getByRole('button', { name: 'Save parties' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Shares must total 100% (currently 80%)' })).toBeVisible();
  await expect(page.getByTestId('summary-row')).toContainText('80');

  await page.keyboard.press('Alt+n');
  await grid.getByRole('textbox', { name: 'Name, row 3' }).fill('Riley Shaw');
  await grid.getByRole('spinbutton', { name: 'Share %, row 3' }).fill('20');
  await expect(page.getByRole('status').filter({ hasText: '1 added · 1 changed · 0 removed' })).toBeVisible();

  await page.keyboard.press('Control+s');
  await expect(page.getByText('Parties saved')).toBeVisible();
  await expect(page.getByTestId('summary-row')).toContainText('3 parties');
  await expect(page.getByRole('button', { name: 'Save parties' })).toBeDisabled();
});
