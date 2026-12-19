import { defineConfig } from '@playwright/test';
import { env } from './tests/smoke/env.mjs';

// Smoke test: `npm run test:smoke`. Starts the backend (port 3000, on a
// database of its own that is emptied first, see tests/smoke/env.mjs) and the
// Astro frontend (port 4321). Stop `npm run dev` first: both ports must be free.
export default defineConfig({
  testDir: './tests/smoke',
  // One editing session, in order
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? 'line' : [ [ 'list' ], [ 'html', { open: 'never' } ] ],
  use: {
    baseURL: 'http://localhost:4321',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  webServer: [
    {
      command: 'node tests/smoke/start-backend.mjs',
      port: 3000,
      // The first start builds the admin UI
      timeout: 300_000,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe'
    },
    {
      // --ignore-lock: a foreground server Playwright can stop. Without it,
      // Astro runs `astro dev` in the background when an AI agent starts it,
      // and Playwright sees the command exit at once
      command: 'npx astro dev --port 4321 --ignore-lock',
      cwd: './frontend',
      env: env.frontend,
      url: 'http://localhost:4321/',
      timeout: 120_000,
      reuseExistingServer: false
    }
  ]
});
