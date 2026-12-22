// Resumable upload against a small TUS server on this computer. The server cuts the connection in the middle of a
// part, as a dropped wifi would, and the test checks that the upload goes on from the saved position (E02-REQ-27).
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { startTusUpload } from './lib/videoUpload.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, PATCH, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Expose-Headers': 'Upload-Offset, Location, Upload-Length, Tus-Resumable',
  'Tus-Resumable': '1.0.0',
};

interface Fake {
  server: Server;
  url: string;
  received: Buffer[];
  creates: number;
  heads: number;
  authorizations: string[];
  metadata: string[];
}

function totalBytes(fake: Fake): number {
  return fake.received.reduce((n, b) => n + b.length, 0);
}

async function startFakeStorage(options: { cutAfterBytes?: number }): Promise<Fake> {
  const fake: Fake = { server: undefined as never, url: '', received: [], creates: 0, heads: 0, authorizations: [], metadata: [] };
  let uploadLength = 0;
  let cut = options.cutAfterBytes !== undefined;
  const handler = (req: IncomingMessage, res: ServerResponse) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS).end();
      return;
    }
    fake.authorizations.push(String(req.headers.authorization));
    if (req.method === 'POST') {
      fake.creates += 1;
      uploadLength = Number(req.headers['upload-length']);
      fake.metadata.push(String(req.headers['upload-metadata']));
      res.writeHead(201, { ...CORS, Location: `${fake.url}/storage/v1/upload/resumable/abc` }).end();
    } else if (req.method === 'HEAD') {
      fake.heads += 1;
      res.writeHead(200, { ...CORS, 'Upload-Offset': String(totalBytes(fake)), 'Upload-Length': String(uploadLength), 'Cache-Control': 'no-store' }).end();
    } else if (req.method === 'PATCH') {
      const parts: Buffer[] = [];
      req.on('data', (chunk: Buffer) => {
        parts.push(chunk);
        const sofar = totalBytes(fake) + parts.reduce((n, b) => n + b.length, 0);
        if (cut && sofar >= (options.cutAfterBytes ?? 0)) {
          cut = false;
          fake.received.push(...parts); // what arrived before the cut is saved
          req.socket.destroy();
        }
      });
      req.on('end', () => {
        if (req.socket.destroyed) return;
        fake.received.push(...parts);
        res.writeHead(204, { ...CORS, 'Upload-Offset': String(totalBytes(fake)) }).end();
      });
    }
  };
  fake.server = createServer(handler);
  await new Promise<void>((resolve) => fake.server.listen(0, '127.0.0.1', resolve));
  fake.url = `http://127.0.0.1:${(fake.server.address() as AddressInfo).port}`;
  return fake;
}

const servers: Server[] = [];
afterEach(() => {
  for (const s of servers.splice(0)) s.close();
});

// Under Vitest the Node build of tus-js-client is loaded, which reads a Buffer; the browser build reads a File the same
// way through the protocol. The test is about the protocol: parts, tokens, resuming.
function fileOf(size: number): Buffer & { name: string } {
  const bytes = Buffer.alloc(size);
  for (let i = 0; i < size; i += 1) bytes[i] = i % 251;
  return Object.assign(bytes, { name: 'bai.mp4' });
}

describe('startTusUpload', () => {
  it('sends the file in parts, reports progress and takes a fresh token for every request', async () => {
    const fake = await startFakeStorage({});
    servers.push(fake.server);
    const file = fileOf(2_500_000);
    let tokens = 0;
    const percents: number[] = [];
    const handle = startTusUpload(
      { supabaseUrl: fake.url, anonKey: 'anon', getAccessToken: async () => `token-${(tokens += 1)}` },
      { file: file as unknown as Blob, bucket: 'lesson-videos', path: 'c/co/l/up.mp4', partBytes: 1_000_000, retryDelays: [0, 50], onStatus: (s) => percents.push(s.percent) },
    );
    await handle.done;
    expect(totalBytes(fake)).toBe(file.length);
    expect(Buffer.concat(fake.received).equals(Buffer.from(file))).toBe(true);
    expect(percents.at(-1)).toBe(100);
    expect(percents).toEqual([...percents].sort((a, b) => a - b));
    expect(new Set(fake.authorizations).size).toBe(fake.authorizations.length); // a new token each time
    expect(fake.metadata[0]).toContain('bucketName');
  });

  it('E02-REQ-27: continues from the saved position after the connection drops, without starting over', async () => {
    const fake = await startFakeStorage({ cutAfterBytes: 1_500_000 });
    servers.push(fake.server);
    const file = fileOf(2_500_000);
    const handle = startTusUpload(
      { supabaseUrl: fake.url, anonKey: 'anon', getAccessToken: async () => 'token' },
      { file: file as unknown as Blob, bucket: 'lesson-videos', path: 'c/co/l/up2.mp4', partBytes: 1_000_000, retryDelays: [0, 50, 50, 50], onStatus: () => {} },
    );
    await handle.done;
    expect(fake.creates).toBe(1); // the upload was created once, never restarted
    expect(fake.heads).toBeGreaterThanOrEqual(1); // the client asked where it stood before continuing
    expect(totalBytes(fake)).toBe(file.length);
    expect(Buffer.concat(fake.received).equals(Buffer.from(file))).toBe(true);
  });
});
