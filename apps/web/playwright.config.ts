import { defineConfig, devices } from '@playwright/test';

const apiPort = 3320;
const webPort = 4180;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${webPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } }],
  webServer: [
    {
      command: 'node ../api/dist/main.js',
      url: `http://localhost:${apiPort}/api/health`,
      env: { PORT: String(apiPort) },
      reuseExistingServer: false,
    },
    {
      command: `npx vite preview --port ${webPort} --strictPort`,
      url: `http://localhost:${webPort}`,
      env: { API_URL: `http://localhost:${apiPort}` },
      reuseExistingServer: false,
    },
  ],
});
