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

// Study state kept on this phone only (AD-42). Every key holds the account id, so two learners who share a phone never
// see each other's course or ticks. Nothing here is lesson content (AD-41).
const studyKey = (accountId: string, name: string) => `shuoba.${accountId}.${name}`;

/** E03-REQ-01: the course the learner picked last on this phone. */
export function getLastCourseId(accountId: string): string | null {
  return safeStorage()?.getItem(studyKey(accountId, 'lastCourse')) ?? null;
}

export function setLastCourseId(accountId: string, courseId: string): void {
  try {
    safeStorage()?.setItem(studyKey(accountId, 'lastCourse'), courseId);
  } catch {
    // A full or blocked storage only means the choice is not remembered.
  }
}

/** E03-REQ-26: the steps of a lesson the learner left with "Tiếp tục" on this phone. */
export function getFinishedSteps(accountId: string, lessonId: string): string[] {
  try {
    const raw = safeStorage()?.getItem(studyKey(accountId, `steps.${lessonId}`));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function setFinishedSteps(accountId: string, lessonId: string, steps: readonly string[]): void {
  try {
    safeStorage()?.setItem(studyKey(accountId, `steps.${lessonId}`), JSON.stringify(steps));
  } catch {
    // Not remembered; the ticks are only a convenience.
  }
}

/** E03-REQ-38: where the learner stopped in a video, in seconds. It stays on this phone only (Thành, 2026-12-24). */
export function getVideoPosition(accountId: string, videoId: string): number {
  try {
    const value = Number(safeStorage()?.getItem(studyKey(accountId, `video.${videoId}`)));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

/** 0 clears the saved position. */
export function setVideoPosition(accountId: string, videoId: string, seconds: number): void {
  try {
    const key = studyKey(accountId, `video.${videoId}`);
    if (seconds > 0) safeStorage()?.setItem(key, String(Math.floor(seconds)));
    else safeStorage()?.removeItem(key);
  } catch {
    // Not remembered; the video starts from the beginning next time.
  }
}
