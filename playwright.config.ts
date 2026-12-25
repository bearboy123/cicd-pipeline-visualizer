import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 300_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3000',
    browserName: 'chromium',
    timezoneId: 'UTC',
    launchOptions: {
      args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'],
    },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://127.0.0.1:3000',
    env: { NEXT_PUBLIC_USE_MOCKS: 'true' },
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
