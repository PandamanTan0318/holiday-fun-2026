import { defineConfig, devices } from '@playwright/test';

const PORT = 4174;

/** Browser tests for the built page. Run `npx vite build holiday` first. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: '../test-results/holiday',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
