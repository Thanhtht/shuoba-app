import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inspectVideoFile, isAac, isH264, looksLikeMp4, readMovieInfo } from './lib/videoCheck.ts';

async function fixture(name: string, type = 'video/mp4'): Promise<File> {
  const bytes = await readFile(join(process.cwd(), 'src', 'test-fixtures', name));
  return new File([new Uint8Array(bytes)], name, { type });
}

const LIMIT = 50 * 1024 * 1024;

describe('video file check (E02-REQ-29, E02-REQ-30)', () => {
  it('accepts H.264 video with AAC audio and reads the length', async () => {
    expect(await inspectVideoFile(await fixture('h264-aac.mp4'), LIMIT)).toEqual({ ok: true, durationSeconds: 2 });
  });

  it('accepts a video without sound', async () => {
    expect(await inspectVideoFile(await fixture('h264-silent.mp4'), LIMIT)).toMatchObject({ ok: true });
  });

  it('E02-REQ-30: refuses HEVC video (the format of many iPhone videos)', async () => {
    expect(await inspectVideoFile(await fixture('hevc-aac.mp4'), LIMIT)).toEqual({ ok: false, reason: 'NOT_H264' });
  });

  it('refuses audio that is not AAC', async () => {
    expect(await inspectVideoFile(await fixture('h264-mp3.mp4'), LIMIT)).toEqual({ ok: false, reason: 'NOT_AAC' });
  });

  it('E02-REQ-29: refuses a MOV file by its type or name, before reading it', async () => {
    const mov = new File([new Uint8Array(10)], 'iphone.mov', { type: 'video/quicktime' });
    expect(await inspectVideoFile(mov, LIMIT)).toEqual({ ok: false, reason: 'NOT_MP4' });
    expect(looksLikeMp4({ name: 'a.MP4', type: '' })).toBe(true);
    expect(looksLikeMp4({ name: 'a.mov', type: '' })).toBe(false);
  });

  it('E02-REQ-29: refuses a file above the plan limit', async () => {
    const file = await fixture('h264-aac.mp4');
    expect(await inspectVideoFile(file, file.size - 1)).toEqual({ ok: false, reason: 'TOO_LARGE' });
    expect(await inspectVideoFile(file, file.size)).toMatchObject({ ok: true });
  });

  it('refuses a file that is not a movie at all', async () => {
    const junk = new File([new Uint8Array(2000).fill(7)], 'x.mp4', { type: 'video/mp4' });
    expect(await inspectVideoFile(junk, LIMIT)).toEqual({ ok: false, reason: 'UNREADABLE' });
  });

  it('finds a header at the end of the file by reading in small chunks', async () => {
    const file = await fixture('h264-aac.mp4');
    const info = await readMovieInfo(file, 2048);
    expect(info?.videoTracks[0]?.codec).toMatch(/^avc1/);
  });

  it('classifies codecs', () => {
    expect(isH264('avc1.64001f')).toBe(true);
    expect(isH264('hvc1.1.6.L93.B0')).toBe(false);
    expect(isH264('hev1.1.6.L93.B0')).toBe(false);
    expect(isAac('mp4a.40.2')).toBe(true);
    expect(isAac('mp4a.6b')).toBe(false);
  });
});
