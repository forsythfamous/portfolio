import { defineConfig } from '@playwright/test';

// Runs against the built site in dist/. PW_CHANNEL=chrome uses an installed browser.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: 'http://localhost:4399', channel: process.env.PW_CHANNEL },
  webServer: { command: 'npm run preview -- --port 4399 --ignore-lock', url: 'http://localhost:4399', reuseExistingServer: false },
});
