// Adapter for full screen (AD-13, AD-39). The video player puts its own container (video, usernames, controls) in full
// screen; the phone's native video player is never used, because it would hide the username (INV-2).
import type { PlayerFullscreen } from '@shuoba/lesson-view';

type TurnableOrientation = ScreenOrientation & { lock?: (orientation: 'landscape') => Promise<void> };

/** Android: any element can go full screen. iPhone Safari cannot, and the player then fills the page itself. */
export function canGoFullscreen(): boolean {
  return typeof document !== 'undefined' && document.fullscreenEnabled === true;
}

async function turnToLandscape(): Promise<void> {
  try {
    await (screen.orientation as TurnableOrientation | undefined)?.lock?.('landscape');
  } catch {
    // Some browsers refuse; the learner turns the phone by hand.
  }
}

function turnBack(): void {
  try {
    screen.orientation?.unlock?.();
  } catch {
    // Nothing to give back.
  }
}

export async function enterFullscreen(element: HTMLElement): Promise<void> {
  if (!canGoFullscreen()) throw new Error('FULLSCREEN_UNSUPPORTED');
  await element.requestFullscreen();
  await turnToLandscape();
}

export async function exitFullscreen(): Promise<void> {
  turnBack();
  if (typeof document !== 'undefined' && document.fullscreenElement) await document.exitFullscreen();
}

export const playerFullscreen: PlayerFullscreen = {
  canElementFullscreen: canGoFullscreen,
  enter: enterFullscreen,
  exit: exitFullscreen,
  isActive: (element) => document.fullscreenElement === element,
  onChange(listener) {
    document.addEventListener('fullscreenchange', listener);
    return () => document.removeEventListener('fullscreenchange', listener);
  },
};
