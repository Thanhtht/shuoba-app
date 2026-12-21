// Adapter for browser storage (AD-13). Screens never touch localStorage directly.
const SKIP_INSTALL_KEY = 'shuoba.installGuideSkipped';

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    // Some in-app browsers block storage; behave as if nothing was saved.
    return undefined;
  }
}

/** E01-REQ-02: the learner chose "Bỏ qua, dùng trên trình duyệt" on this browser. */
export function isInstallGuideSkipped(): boolean {
  return safeStorage()?.getItem(SKIP_INSTALL_KEY) === '1';
}

export function skipInstallGuide(): void {
  safeStorage()?.setItem(SKIP_INSTALL_KEY, '1');
}
