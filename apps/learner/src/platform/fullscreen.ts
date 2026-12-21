// Adapter for full screen (AD-13). Used later by the video player; here it only fixes the shape.
export function canGoFullscreen(): boolean {
  return typeof document !== 'undefined' && document.fullscreenEnabled === true;
}

export async function enterFullscreen(element: HTMLElement): Promise<void> {
  if (!canGoFullscreen()) return;
  await element.requestFullscreen();
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document !== 'undefined' && document.fullscreenElement) await document.exitFullscreen();
}
