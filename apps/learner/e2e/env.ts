// Environment of the end-to-end tests. Nothing secret is stored in the repo: everything comes from the shell or CI secrets.
//
//   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY   the development project (public values; needed by the locally started apps)
//   E2E_ADMIN_USERNAME, E2E_ADMIN_PASSWORD      an admin account that already has its personal password
//   E2E_LEARNER_BASE_URL, E2E_ADMIN_BASE_URL    optional: deployed sites to test instead of local dev servers

const REQUIRED = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'E2E_ADMIN_USERNAME', 'E2E_ADMIN_PASSWORD'] as const;

export function missingE2eVariables(): string[] {
  return REQUIRED.filter((name) => !process.env[name]);
}

export function e2eConfigured(): boolean {
  return missingE2eVariables().length === 0;
}

export const SKIP_REASON =
  'End-to-end test skipped: it needs a Supabase development project. Set ' +
  REQUIRED.join(', ') +
  ' (see docs/operations.md, "End-to-end test").';

export function e2eUrls() {
  const learnerBase = process.env.E2E_LEARNER_BASE_URL;
  const adminBase = process.env.E2E_ADMIN_BASE_URL;
  return {
    learner: learnerBase ?? 'http://localhost:5173',
    admin: adminBase ?? 'http://localhost:5174',
    learnerIsLocal: !learnerBase,
    adminIsLocal: !adminBase,
  };
}

export function requireEnv(name: (typeof REQUIRED)[number]): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}
