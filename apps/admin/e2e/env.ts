// Environment of the admin end-to-end test. Nothing secret is stored in the repo.
//   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY   the development project (public values)
//   E2E_ADMIN_USERNAME, E2E_ADMIN_PASSWORD      an admin account that already has its personal password
//   E2E_ADMIN_BASE_URL                          optional: a deployed admin site instead of a local dev server
const REQUIRED = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'E2E_ADMIN_USERNAME', 'E2E_ADMIN_PASSWORD'] as const;

export function e2eConfigured(): boolean {
  return REQUIRED.every((name) => Boolean(process.env[name]));
}

export const SKIP_REASON =
  'End-to-end test skipped: it needs a Supabase development project. Set ' +
  REQUIRED.join(', ') +
  ' (see docs/operations.md, "End-to-end test").';

export const adminBaseUrl = process.env.E2E_ADMIN_BASE_URL ?? 'http://localhost:5174';
export const adminIsLocal = !process.env.E2E_ADMIN_BASE_URL;
