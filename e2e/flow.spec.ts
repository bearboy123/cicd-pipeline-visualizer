import { expect, test } from '@playwright/test';

test('selects a run, views its graph, books, and reports a conflict', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /CI #101 main/ }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(5);

  const bookingPanel = page.getByRole('region', { name: 'Bookings' });
  await expect(bookingPanel.getByText('operator-a')).toBeVisible();

  await bookingPanel.getByLabel('Start').fill('2026-11-02T10:00');
  await bookingPanel.getByLabel('End').fill('2026-11-02T11:00');
  await bookingPanel.getByLabel('Owner').fill('operator-b');
  await bookingPanel.getByRole('button', { name: 'Reserve' }).click();
  await expect(bookingPanel.getByText(/operator-b/)).toBeVisible();

  await bookingPanel.getByLabel('Start').fill('2026-11-01T10:15');
  await bookingPanel.getByLabel('End').fill('2026-11-01T10:45');
  await bookingPanel.getByLabel('Owner').fill('operator-c');
  await bookingPanel.getByRole('button', { name: 'Reserve' }).click();
  await expect(bookingPanel.getByRole('alert')).toHaveText(
    'The requested time overlaps an existing booking.',
  );
});
