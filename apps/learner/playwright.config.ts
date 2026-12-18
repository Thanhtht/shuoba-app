import { defineConfig } from '@playwright/test';
import { e2eConfigured, e2eUrls } from './e2e/env.ts';

// The end-to-end test needs a real Supabase project, so it runs only when the E2E variables are set
// (see docs/operations.md, "End-to-end test"). Without them the test is skipped and no server is started.
const urls = e2eUrls();

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  retries: 0,
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // Starts the two apps locally unless E2E_LEARNER_BASE_URL / E2E_ADMIN_BASE_URL point at deployed (preview) sites.
  webServer: e2eConfigured()
    ? [
        ...(urls.learnerIsLocal
          ? [{ command: 'pnpm exec vite --port 5173 --strictPort', url: urls.learner, reuseExistingServer: true, timeout: 60_000 }]
          : []),
        ...(urls.adminIsLocal
          ? [
              {
                command: 'pnpm --filter admin exec vite --port 5174 --strictPort',
                cwd: '../..',
                url: urls.admin,
                reuseExistingServer: true,
                timeout: 60_000,
              },
            ]
          : []),
      ]
    : [],
});
