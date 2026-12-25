// The one list of analytics event names (AD-12). Names are `object_action`, lower snake case, past tense.
// Events identify a learner by account id only: no name, username or phone number.
// Epic E01 starts the list with `login_succeeded`, epic E03 adds the study events; epic E05 completes it and wires PostHog.

export interface AnalyticsEventMap {
  login_succeeded: { account_id: string };
  /** The course page of a course appears for the first time after app start or after a switch (E03-REQ-33). */
  course_opened: { account_id: string; course_id: string };
  /** Lesson content appears. */
  lesson_opened: { account_id: string; lesson_id: string };
  /** The server confirms a new completion. */
  lesson_completed: { account_id: string; lesson_id: string };
  /** First play after a video part opens (E03-REQ-47). */
  video_started: { account_id: string; lesson_id: string; video_id: string };
  /** A video part reaches its end. */
  video_finished: { account_id: string; lesson_id: string; video_id: string };
  /** "Không phát được video." appears. */
  video_failed: { account_id: string; lesson_id: string; video_id: string };
  /** A learner starts a quiz (E04-REQ-34). */
  quiz_started: { account_id: string; lesson_id: string };
  /** The server graded a submission. */
  quiz_submitted: { account_id: string; lesson_id: string; passed: boolean };
  /** The end of a review round appears (E03-REQ-59). */
  review_round_finished: { account_id: string; course_id: string };
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export const ANALYTICS_EVENT_NAMES = ['login_succeeded', 'course_opened', 'lesson_opened', 'lesson_completed', 'video_started', 'video_finished', 'video_failed', 'review_round_finished', 'quiz_started', 'quiz_submitted'] as const satisfies readonly AnalyticsEventName[];

export type TrackSink = (name: AnalyticsEventName, properties: Record<string, unknown>) => void;

let sink: TrackSink | null = null;

/** Plug in a sink (PostHog in epic E05, a logger in development). Pass null to go back to the no-op. */
export function setTrackSink(next: TrackSink | null): void {
  sink = next;
}

/** Development helper: print every event to the console. */
export function enableConsoleTracking(): void {
  setTrackSink((name, properties) => console.debug('[track]', name, properties));
}

/** The only function that sends analytics events (AD-12). A no-op until a sink is set. */
export function track<N extends AnalyticsEventName>(name: N, properties: AnalyticsEventMap[N]): void {
  sink?.(name, { ...properties });
}
