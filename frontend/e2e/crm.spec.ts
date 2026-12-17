import { test, expect } from '@playwright/test';

test.describe('LeadFlow AI End-to-End CRM Flow', () => {
  const uniqueId = Date.now();
  const ownerEmail = `e2e.owner.${uniqueId}@leadflow.test`;
  const password = 'Password@123';

  test('register, login, create lead, update status, create follow-up, and view dashboard', async ({
    page,
  }) => {
    // 1. Register new organization
    await page.goto('/register');
    await page.getByLabel('Your Full Name').fill('E2E Owner');
    await page.getByLabel('Work Email').fill(ownerEmail);
    await page.getByLabel('Company / Organization Name').fill(`E2E Realty ${uniqueId}`);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: /Create Organization/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /CRM Dashboard/i })).toBeVisible();

    // 2. Create Lead
    await page.getByRole('link', { name: /^Leads$/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/leads/);
    await page.getByRole('button', { name: /Add Lead/i }).click();
    await page.getByLabel('Full Name').fill('E2E Client One');
    await page.getByLabel('Email').fill(`client.${uniqueId}@example.com`);
    await page.getByLabel('Estimated Budget ($)').fill('15000');
    await page.getByRole('button', { name: /Create Lead/i }).click();
    await expect(page.getByText('E2E Client One')).toBeVisible();

    // 3. Update Lead Status on Pipeline
    await page.getByRole('link', { name: /Sales Pipeline/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/pipeline/);
    await page
      .getByLabel('Move E2E Client One stage')
      .selectOption('Qualified');
    await expect(page.getByLabel('Move E2E Client One stage')).toHaveValue(
      'Qualified'
    );

    // 4. Create Follow-up Task
    await page.getByRole('link', { name: /Tasks & Follow-ups/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/tasks/);
    await page.getByRole('button', { name: /New Task/i }).click();
    await page.getByLabel('Task Title').fill('E2E Discovery Call');
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    await page.getByLabel('Due Date & Time').fill(tomorrow);
    await page.getByRole('button', { name: /Save Task/i }).click();
    await expect(page.getByText('E2E Discovery Call')).toBeVisible();

    // 5. Return to Dashboard and verify live counts
    await page.getByRole('link', { name: /^Dashboard$/i }).click();
    await expect(page.getByText('E2E Client One')).toBeVisible();
  });
});
