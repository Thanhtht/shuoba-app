// E01-REQ-22: an admin session that has not been used for 7 days ends. The database applies the same rule to
// `auth.sessions.refreshed_at`, but Supabase renews that time whenever the browser refreshes its token on opening,
// so the website also remembers when the teacher last used it, and checks that time when it opens.

export const ADMIN_IDLE_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'shuoba-admin-last-active';

/** The part of `localStorage` this module uses, so tests can plug in a fake. */
export interface ActivityStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function browserStore(): ActivityStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function markActive(store: ActivityStore | null, now: number): void {
  try {
    store?.setItem(STORAGE_KEY, String(now));
  } catch {
    // Storage full or blocked: the database rule still applies.
  }
}

export function clearActive(store: ActivityStore | null): void {
  try {
    store?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** True when a "last used" time is stored and is more than 7 days before `now`. */
export function isIdleExpired(store: ActivityStore | null, now: number): boolean {
  const raw = store?.getItem(STORAGE_KEY);
  if (!raw) return false;
  const last = Number(raw);
  return Number.isFinite(last) && now - last > ADMIN_IDLE_LIMIT_MS;
}
