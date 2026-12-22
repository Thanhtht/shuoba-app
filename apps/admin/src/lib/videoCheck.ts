// Checks a video file in the browser before anything is sent (E02-REQ-29, E02-REQ-30, arch-epic "Video upload").
// The server enforces type and size again; the codec check runs here only, because cheap phones cannot play HEVC.
import { createFile, MP4BoxBuffer, type Movie } from 'mp4box';

export type VideoRefusal = 'NOT_MP4' | 'TOO_LARGE' | 'NOT_H264' | 'NOT_AAC' | 'UNREADABLE';

export type VideoInspection = { ok: true; durationSeconds: number | null } | { ok: false; reason: VideoRefusal };

const CHUNK_BYTES = 4 * 1024 * 1024;

/** True for a file that claims to be MP4: the browser's type, or the ending of the name when the type is empty. */
export function looksLikeMp4(file: { name: string; type: string }): boolean {
  if (file.type) return file.type === 'video/mp4';
  return /\.mp4$/i.test(file.name);
}

/**
 * Reads the movie header. An MP4 may keep its header at the end of the file, so the parser says where it needs the
 * next bytes and the loop jumps there; only a few megabytes are read for a normal file.
 */
export async function readMovieInfo(file: Blob, chunkBytes = CHUNK_BYTES): Promise<Movie | null> {
  const mp4 = createFile();
  let info: Movie | null = null;
  let failed = false;
  mp4.onReady = (movie) => {
    info = movie;
  };
  mp4.onError = () => {
    failed = true;
  };
  let position = 0;
  let guard = 0;
  while (!info && !failed && position < file.size && guard < 4096) {
    guard += 1;
    const slice = await file.slice(position, position + chunkBytes).arrayBuffer();
    const next = mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(slice, position));
    position = typeof next === 'number' && next > position ? next : position + slice.byteLength;
  }
  return info;
}

/** H.264 video sample entries start with "avc"; HEVC starts with "hvc" or "hev". */
export function isH264(codec: string): boolean {
  return /^avc[1-4]\b/i.test(codec);
}

/** AAC audio is "mp4a.40.x". */
export function isAac(codec: string): boolean {
  return /^mp4a\.40\./i.test(codec);
}

export async function inspectVideoFile(file: File, limitBytes: number): Promise<VideoInspection> {
  if (!looksLikeMp4(file)) return { ok: false, reason: 'NOT_MP4' };
  if (file.size > limitBytes) return { ok: false, reason: 'TOO_LARGE' };
  let movie: Movie | null = null;
  try {
    movie = await readMovieInfo(file);
  } catch {
    movie = null;
  }
  if (!movie || movie.videoTracks.length === 0) return { ok: false, reason: 'UNREADABLE' };
  if (!movie.videoTracks.every((track) => isH264(track.codec))) return { ok: false, reason: 'NOT_H264' };
  if (!movie.audioTracks.every((track) => isAac(track.codec))) return { ok: false, reason: 'NOT_AAC' };
  const seconds = movie.timescale > 0 ? movie.duration / movie.timescale : null;
  return { ok: true, durationSeconds: seconds !== null && Number.isFinite(seconds) ? Math.round(seconds) : null };
}
