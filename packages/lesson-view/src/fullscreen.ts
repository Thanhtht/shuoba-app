/**
 * What the video player needs from the device to show its container in full screen (AD-13, AD-39). The learner app
 * hands in its own adapter (with screen turning); the teacher's preview uses this plain one.
 */
export interface PlayerFullscreen {
  /** The browser can show any element (not only a video element) in full screen. False on iPhone. */
  canElementFullscreen(): boolean;
  enter(element: HTMLElement): Promise<void>;
  exit(): Promise<void>;
  /** `element` is the one shown in full screen right now. */
  isActive(element: HTMLElement): boolean;
  /** Calls back when full screen starts or ends; returns the function that stops listening. */
  onChange(listener: () => void): () => void;
}

export const browserFullscreen: PlayerFullscreen = {
  canElementFullscreen: () => typeof document !== 'undefined' && document.fullscreenEnabled === true,
  enter: (element) => element.requestFullscreen(),
  exit: async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
  },
  isActive: (element) => document.fullscreenElement === element,
  onChange(listener) {
    document.addEventListener('fullscreenchange', listener);
    return () => document.removeEventListener('fullscreenchange', listener);
  },
};
