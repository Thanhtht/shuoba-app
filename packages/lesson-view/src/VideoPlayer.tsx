import { useCallback, useEffect, useRef, useState } from 'react';
import { browserFullscreen, type PlayerFullscreen } from './fullscreen.ts';
import type { GetFileUrl } from './NotesView.tsx';
import type { LessonVideo } from './types.ts';
import { lessonViewText } from './vi.ts';

/** "6:05" for 365 seconds; empty when the length is not known. */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '';
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  );
}
function FullscreenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
    </svg>
  );
}
function ExitFullscreenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
    </svg>
  );
}

export type VideoEventType = 'started' | 'finished' | 'failed';

/** What the learner app hands to the player (AD-40). Absent for the teacher's preview: no username, no saved position. */
export interface PlayerLearner {
  /** Shown over the picture, fixed and moving (INV-2). An empty username means no playback. */
  username: string;
  /** Seconds where the learner stopped on this phone; 0 when there is nothing saved (E03-REQ-38). */
  getPosition(videoId: string): number;
  /** Saves the position; 0 clears it. */
  savePosition(videoId: string, seconds: number): void;
  fullscreen: PlayerFullscreen;
  onVideoEvent(type: VideoEventType, videoId: string): void;
}

type FullscreenMode = 'normal' | 'native' | 'page';

const MOVE_EVERY_MS = 30_000;
const SAVE_EVERY_SECONDS = 5;
const HINT_MS = 4_000;

/** A place for the moving username: inside the picture and clear of the fixed one in the bottom right corner (E03-REQ-40). */
function pickSpot(): { x: number; y: number } {
  return { x: 5 + Math.random() * 50, y: 12 + Math.random() * 55 };
}

function isUpright(): boolean {
  return typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
}

/**
 * Plays one lesson video (DESIGN.md "video-player": dark surface, red control bar). The file is private: the view asks for
 * a link that works for 3 hours and a new one when playback fails (BR-07). The browser's own controls and player never
 * show (AD-38, AD-39): own controls, full screen acts on this container, so the username stays visible (INV-2). No
 * download, picture-in-picture or casting (E03-REQ-43).
 */
export function VideoPlayer({
  video,
  getFileUrl,
  learner,
  onEnded,
}: {
  video: LessonVideo;
  getFileUrl: GetFileUrl;
  learner?: PlayerLearner;
  /** The video reached its end. */
  onEnded?: () => void;
}) {
  const fullscreen = learner?.fullscreen ?? browserFullscreen;
  // No username, no video (INV-2).
  const blocked = !!learner && learner.username.trim() === '';
  const [state, setState] = useState<{ url?: string; failed?: boolean }>({});
  const [load, setLoad] = useState({ n: 0, fresh: false });
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState({ current: 0, total: video.duration_seconds ?? 0 });
  const [mode, setMode] = useState<FullscreenMode>('normal');
  const [upright, setUpright] = useState(isUpright);
  const [landscapeVideo, setLandscapeVideo] = useState(true);
  const [hint, setHint] = useState(false);
  const [spot, setSpot] = useState(pickSpot);
  const box = useRef<HTMLDivElement>(null);
  const element = useRef<HTMLVideoElement>(null);

  // Latest values for code that runs outside a render (timers, page events). Kept in one ref, written after each render.
  const latest = useRef({ learner, onEnded });
  useEffect(() => {
    latest.current = { learner, onEnded };
    modeRef.current = mode;
  });
  const [savedAtStart] = useState(() => (learner && !blocked ? learner.getPosition(video.id) : 0));
  const lastTime = useRef(savedAtStart);
  const lastSaved = useRef(savedAtStart);
  const modeRef = useRef<FullscreenMode>('normal');
  const resumePlay = useRef(false);
  const triedFresh = useRef(false);
  const started = useRef(false);
  const finished = useRef(false);

  useEffect(() => {
    if (blocked) return;
    let cancelled = false;
    setState({});
    setPlaying(false);
    const request = load.fresh ? getFileUrl('lesson-videos', video.file_path, { fresh: true }) : getFileUrl('lesson-videos', video.file_path);
    request.then(
      (url) => !cancelled && setState({ url }),
      () => !cancelled && setState({ failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [video.file_path, getFileUrl, load, blocked]);

  const failed = !!state.failed;
  useEffect(() => {
    if (failed) latest.current.learner?.onVideoEvent('failed', video.id);
  }, [failed, video.id]);

  const savePosition = useCallback(
    (seconds: number) => {
      lastSaved.current = seconds;
      latest.current.learner?.savePosition(video.id, seconds);
    },
    [video.id],
  );

  // E03-REQ-38: keep the place when the learner leaves (app to the background, closing the page, another screen).
  useEffect(() => {
    const keep = () => {
      if (!finished.current && lastTime.current > 0) savePosition(lastTime.current);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') keep();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', keep);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', keep);
      keep();
    };
  }, [savePosition]);

  // E03-REQ-40: the second username changes place about every 30 seconds while the video plays.
  useEffect(() => {
    if (!playing || !learner) return;
    const timer = setInterval(() => setSpot(pickSpot()), MOVE_EVERY_MS);
    return () => clearInterval(timer);
  }, [playing, learner]);

  // Full screen.
  useEffect(
    () =>
      fullscreen.onChange(() => {
        const container = box.current;
        if (container && !fullscreen.isActive(container)) setMode((m) => (m === 'native' ? 'normal' : m));
      }),
    [fullscreen],
  );
  useEffect(() => {
    if (mode !== 'page') return;
    const update = () => setUpright(isUpright());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setHint(true);
    const timer = setTimeout(() => setHint(false), HINT_MS);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      document.body.style.overflow = previous;
      clearTimeout(timer);
      setHint(false);
    };
  }, [mode]);
  useEffect(
    () => () => {
      // Leaving the screen while in full screen must not leave the browser stuck in it.
      if (modeRef.current === 'native') void fullscreen.exit().catch(() => undefined);
    },
    [fullscreen],
  );

  async function toggleFullscreen() {
    if (mode !== 'normal') {
      if (mode === 'native') await fullscreen.exit().catch(() => undefined);
      setMode('normal');
      return;
    }
    const container = box.current;
    if (container && fullscreen.canElementFullscreen()) {
      try {
        await fullscreen.enter(container);
        setMode('native');
        return;
      } catch {
        // The browser refused: fall back to filling the page.
      }
    }
    setMode('page');
  }

  const toggle = useCallback(() => {
    const media = element.current;
    if (!media) return;
    if (media.paused) void media.play().catch(() => setState({ failed: true }));
    else media.pause();
  }, []);

  function retry() {
    triedFresh.current = false;
    resumePlay.current = false;
    setLoad((l) => ({ n: l.n + 1, fresh: true }));
  }

  const rotated = mode === 'page' && upright && landscapeVideo;
  const full = mode !== 'normal';
  const className = ['lv-player', full ? 'lv-player-full' : '', mode === 'page' ? 'lv-player-page' : '', rotated ? 'lv-player-rotated' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className} ref={box} onContextMenu={(e) => e.preventDefault()}>
      <div className="lv-player-screen">
        {state.url && (
          <video
            key={state.url}
            ref={element}
            className="lv-player-video"
            src={state.url}
            preload="metadata"
            playsInline
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload noremoteplayback nofullscreen"
            x-webkit-airplay="deny"
            aria-label={video.title}
            onClick={toggle}
            onPlay={() => {
              setPlaying(true);
              if (!started.current) {
                started.current = true;
                learner?.onVideoEvent('started', video.id);
              }
            }}
            onPause={(e) => {
              setPlaying(false);
              if (!finished.current) {
                lastTime.current = e.currentTarget.currentTime;
                if (lastTime.current > 0) savePosition(lastTime.current);
              }
            }}
            onEnded={() => {
              setPlaying(false);
              finished.current = true;
              lastTime.current = 0;
              savePosition(0); // E03-REQ-38: a finished video starts again from the beginning.
              learner?.onVideoEvent('finished', video.id);
              onEnded?.();
            }}
            onLoadedMetadata={(e) => {
              const media = e.currentTarget; // read now: the event object is cleared before a state update runs
              const duration = media.duration;
              const wide = media.videoWidth >= media.videoHeight;
              setTime((t) => ({ ...t, total: Number.isFinite(duration) ? duration : t.total }));
              setLandscapeVideo(wide);
              triedFresh.current = false;
              // Continue where the video stopped; a saved place beyond the length counts as zero (AD-38).
              const at = lastTime.current;
              if (at > 0 && Number.isFinite(duration) && at < duration - 1) {
                media.currentTime = at;
                setTime((t) => ({ ...t, current: at }));
              } else if (at > 0 && Number.isFinite(duration)) {
                lastTime.current = 0;
                savePosition(0);
              }
              if (resumePlay.current) {
                resumePlay.current = false;
                void media.play().catch(() => undefined);
              }
            }}
            onTimeUpdate={(e) => {
              const current = e.currentTarget.currentTime;
              setTime((t) => ({ ...t, current }));
              if (finished.current && current < 1) finished.current = false; // played again after the end
              if (finished.current) return;
              lastTime.current = current;
              if (Math.abs(current - lastSaved.current) >= SAVE_EVERY_SECONDS) savePosition(current);
            }}
            onError={(e) => {
              // E03-REQ-44: the link may have expired. Ask for a new one once and carry on from the same place.
              if (!triedFresh.current) {
                triedFresh.current = true;
                resumePlay.current = !e.currentTarget.paused;
                setLoad((l) => ({ n: l.n + 1, fresh: true }));
              } else {
                setState({ failed: true });
              }
            }}
          />
        )}
        {state.url && learner && !blocked && (
          <>
            <span className="lv-watermark lv-watermark-fixed" aria-hidden="true">
              {learner.username}
            </span>
            <span className="lv-watermark lv-watermark-moving" aria-hidden="true" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
              {learner.username}
            </span>
          </>
        )}
        {hint && rotated && <p className="lv-player-hint">{lessonViewText.rotateHint}</p>}
        {!state.url && !state.failed && !blocked && <p className="lv-player-message">{lessonViewText.videoLoading}</p>}
        {(state.failed || blocked) && (
          <div className="lv-player-message" role="alert">
            <p>{lessonViewText.videoFailed}</p>
            {!blocked && (
              <button type="button" className="lv-player-retry" onClick={retry}>
                {lessonViewText.retry}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="lv-player-bar">
        <button type="button" className="lv-player-button" aria-label={playing ? lessonViewText.pause : lessonViewText.play} disabled={!state.url} onClick={toggle}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <input
          type="range"
          className="lv-player-seek"
          aria-label={lessonViewText.seek}
          min={0}
          max={Math.max(time.total, 1)}
          step={0.1}
          value={Math.min(time.current, Math.max(time.total, 1))}
          disabled={!state.url}
          onChange={(e) => {
            if (element.current) element.current.currentTime = Number(e.target.value);
          }}
        />
        <span className="lv-player-time">
          {formatDuration(time.current)} / {formatDuration(time.total) || '0:00'}
        </span>
        <button
          type="button"
          className="lv-player-button"
          aria-label={full ? lessonViewText.exitFullscreen : lessonViewText.fullscreen}
          disabled={!state.url}
          onClick={() => void toggleFullscreen()}
        >
          {full ? <ExitFullscreenIcon /> : <FullscreenIcon />}
        </button>
      </div>
    </div>
  );
}
