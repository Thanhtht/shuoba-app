import { useState } from 'react';
import type { GetFileUrl } from './NotesView.tsx';
import type { LessonVideo } from './types.ts';
import { formatDuration, PlayIcon, VideoPlayer, type PlayerLearner } from './VideoPlayer.tsx';
import { lessonViewText } from './vi.ts';

/** One step of the lesson (all lecture and situation videos in the teacher's order): the player and the list of its parts. */
export function VideoView({ videos, getFileUrl, learner }: { videos: LessonVideo[]; getFileUrl: GetFileUrl; learner?: PlayerLearner }) {
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [endedId, setEndedId] = useState<string | undefined>(undefined);
  const current = videos.find((v) => v.id === selectedId) ?? videos[0];
  if (!current) return null;
  const currentIndex = videos.indexOf(current);
  const next = videos[currentIndex + 1];

  function select(id: string) {
    setSelectedId(id);
    setEndedId(undefined);
  }

  return (
    <div className="lv-videos">
      <VideoPlayer key={current.id} video={current} getFileUrl={getFileUrl} learner={learner} onEnded={() => setEndedId(current.id)} />
      {/* E03-REQ-37: suggest the next part; never play it by itself. */}
      {next && endedId === current.id && (
        <div className="lv-next-part" role="status">
          <span>{lessonViewText.nextPart.replace('{title}', next.title)}</span>
          <button type="button" className="lv-next-part-button" onClick={() => select(next.id)}>
            {lessonViewText.watchNext.replace('{n}', String(currentIndex + 2))}
          </button>
        </div>
      )}
      <ul className="lv-parts">
        {videos.map((video, index) => {
          const active = video.id === current.id;
          return (
            <li key={video.id}>
              <button type="button" className={`lv-part${active ? ' lv-part-active' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => select(video.id)}>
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
