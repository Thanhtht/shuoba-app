import { useCallback, useEffect, useRef, useState } from 'react';
import type { GetFileUrl } from './NotesView.tsx';
import type { LessonVideo } from './types.ts';
import { lessonViewText } from './vi.ts';

/** "6:05" for 365 seconds; empty when the length is not known. */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '';
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function PlayIcon() {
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

/**
 * Plays one lesson video (DESIGN.md "video-player": dark surface, red control bar). The file is private: the view asks for a
 * link that works for 3 hours, and asks again when playback fails (BR-07). No download, picture-in-picture or casting.
 * The username watermark and the resume position belong to the learning epic.
 */
export function VideoPlayer({ video, getFileUrl }: { video: LessonVideo; getFileUrl: GetFileUrl }) {
  const [state, setState] = useState<{ url?: string; failed?: boolean }>({});
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState({ current: 0, total: video.duration_seconds ?? 0 });
  const box = useRef<HTMLDivElement>(null);
  const element = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let cancelled = false;
    setState({});
    setPlaying(false);
    setTime({ current: 0, total: video.duration_seconds ?? 0 });
    getFileUrl('lesson-videos', video.file_path).then(
      (url) => !cancelled && setState({ url }),
      () => !cancelled && setState({ failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [video.file_path, video.duration_seconds, getFileUrl, attempt]);

  const toggle = useCallback(() => {
    const media = element.current;
    if (!media) return;
    if (media.paused) void media.play().catch(() => setState({ failed: true }));
    else media.pause();
  }, []);

  return (
    <div className="lv-player" ref={box}>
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
            controlsList="nodownload noremoteplayback"
            aria-label={video.title}
            onClick={toggle}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onLoadedMetadata={(e) => {
              const duration = e.currentTarget.duration; // read now: the event object is cleared before a state update runs
              setTime((t) => ({ ...t, total: Number.isFinite(duration) ? duration : t.total }));
            }}
            onTimeUpdate={(e) => {
              const current = e.currentTarget.currentTime;
              setTime((t) => ({ ...t, current }));
            }}
            onError={() => setState({ failed: true })}
          />
        )}
        {!state.url && !state.failed && <p className="lv-player-message">{lessonViewText.videoLoading}</p>}
        {state.failed && (
          <div className="lv-player-message" role="alert">
            <p>{lessonViewText.videoFailed}</p>
            <button type="button" className="lv-player-retry" onClick={() => setAttempt((n) => n + 1)}>
              {lessonViewText.retry}
            </button>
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
          aria-label={lessonViewText.fullscreen}
          disabled={!state.url}
          onClick={() => void (box.current?.requestFullscreen?.() ?? Promise.resolve())}
        >
          <FullscreenIcon />
        </button>
      </div>
    </div>
  );
}

/** One step of the lesson (all lecture and situation videos in the teacher's order): the player and the list of its parts. */
export function VideoView({ videos, getFileUrl }: { videos: LessonVideo[]; getFileUrl: GetFileUrl }) {
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const current = videos.find((v) => v.id === selectedId) ?? videos[0];
  if (!current) return null;
  return (
    <div className="lv-videos">
      <VideoPlayer video={current} getFileUrl={getFileUrl} />
      <ul className="lv-parts">
        {videos.map((video, index) => {
          const active = video.id === current.id;
          return (
            <li key={video.id}>
              <button type="button" className={`lv-part${active ? ' lv-part-active' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => setSelectedId(video.id)}>
                <span className="lv-part-icon">
                  <PlayIcon />
                </span>
                <span className="lv-part-title">
                  {lessonViewText.part.replace('{n}', String(index + 1)).replace('{title}', video.title)}
                  <span className="lv-part-kind">{lessonViewText.kind[video.kind]}</span>
                </span>
                <span className="lv-part-time">{formatDuration(video.duration_seconds)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
