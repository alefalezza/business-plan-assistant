import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  use: {
    viewport: { width: 1300, height: 900 },
    trace: 'retain-on-failure',
    // Sul proprio computer basta Chrome; in CI si usa il browser installato da Playwright.
    ...(process.env.CI ? {} : { channel: 'chrome' }),
  },
});
