// Adapter for install state and the browser's install prompt (AD-13, E01-REQ-01..04).

export interface PlatformInfo {
  userAgent: string;
  /** Launched from the home screen (Android display-mode, iOS `navigator.standalone`). */
  standalone: boolean;
  /** Running inside the Capacitor shell (a store-style app). */
  native: boolean;
}

export type Os = 'android' | 'ios' | 'other';

// Browsers embedded in chat apps cannot install web apps (EXPERIENCE.md, S14).
const IN_APP_PATTERN = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|MicroMessenger|KAKAOTALK/i;

export function detectOs(userAgent: string): Os {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}

/** E01-REQ-01: the link was opened inside Zalo or another in-app browser. */
export function isInAppBrowser(info: PlatformInfo): boolean {
  return !info.native && IN_APP_PATTERN.test(info.userAgent);
}

/** Phones and tablets only: desktop browsers go straight to login. */
export function isPhone(info: PlatformInfo): boolean {
  return detectOs(info.userAgent) !== 'other';
}

export function isInstalled(info: PlatformInfo): boolean {
  return info.standalone || info.native;
}

export function readPlatformInfo(): PlatformInfo {
  const nav = navigator as Navigator & { standalone?: boolean };
  const win = window as Window & { Capacitor?: { isNativePlatform?: () => boolean } };
  return {
    userAgent: nav.userAgent,
    standalone: window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true,
    native: win.Capacitor?.isNativePlatform?.() === true,
  };
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | undefined;
const listeners = new Set<() => void>();

/** Call once at startup: the browser fires `beforeinstallprompt` only once and early (E01-REQ-03). */
export function startInstallPromptListener(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = undefined;
    listeners.forEach((l) => l());
  });
}

export function canPromptInstall(): boolean {
  return deferredPrompt !== undefined;
}

export function onInstallPromptChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Opens the phone's own install dialog. Returns whether the learner accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  deferredPrompt = undefined;
  await event.prompt();
  const choice = await event.userChoice;
  listeners.forEach((l) => l());
  return choice.outcome === 'accepted';
}
