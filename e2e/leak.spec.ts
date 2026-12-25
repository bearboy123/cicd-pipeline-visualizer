import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    gc?: () => void;
  }

  interface Performance {
    memory?: { usedJSHeapSize: number };
  }
}

test('repeated graph mount and unmount stays below 20 MB heap growth', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/');

  const firstRun = page.getByRole('button', { name: /CI #101 main/ });
  const closeGraph = page.getByRole('button', { name: 'Close graph' });
  const graphNodes = page.locator('.react-flow__node');

  await expect(firstRun).toBeVisible();
  const baseline = await page.evaluate(() => {
    if (!window.gc || !performance.memory) {
      throw new Error('Chromium GC and precise heap measurement must be enabled.');
    }
    window.gc();
    return performance.memory.usedJSHeapSize;
  });

  for (let iteration = 0; iteration < 200; iteration += 1) {
    await firstRun.click();
    await expect(graphNodes).toHaveCount(5);
    await closeGraph.click();
    await expect(graphNodes).toHaveCount(0);
    if ((iteration + 1) % 10 === 0) {
      await page.evaluate(() => window.gc?.());
    }
  }

  const finalHeap = await page.evaluate(() => {
    window.gc?.();
    return performance.memory?.usedJSHeapSize ?? 0;
  });
  const heapGrowth = finalHeap - baseline;

  expect(heapGrowth).toBeLessThan(20 * 1024 * 1024);
});
