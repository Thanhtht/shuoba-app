import { defineConfig } from '@playwright/test';
import { adminBaseUrl, adminIsLocal, e2eConfigured } from './e2e/env.ts';

// Runs only when the E2E variables are set; otherwise the test is skipped and no server is started.
// The full Verify path (teacher creates a learner, learner logs in) lives in apps/learner/e2e.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer:
    e2eConfigured() && adminIsLocal
      ? [{ command: 'pnpm exec vite --port 5174 --strictPort', url: adminBaseUrl, reuseExistingServer: true, timeout: 60_000 }]
      : [],
});
