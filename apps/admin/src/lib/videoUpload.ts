// Resumable upload of one video straight to Supabase Storage with the TUS protocol (arch-epic "Video upload").
// No Edge Function carries the file. The browser takes a fresh access token before every request, because a token
// lives one hour and an upload can take longer. Parts are 6 MB, the size Supabase requires.
import { Upload } from 'tus-js-client';

export const UPLOAD_PART_BYTES = 6 * 1024 * 1024;

export interface UploadStatus {
  /** 0 to 100. */
  percent: number;
  /** True while the network is down and the upload waits to continue by itself. */
  waiting: boolean;
}

export interface UploadHandle {
  /** Resolves when every part is stored; rejects when the upload is given up. */
  done: Promise<void>;
  /** Stops the upload. The partly stored file is not removed here (the caller cancels the upload row). */
  abort(): Promise<void>;
}

export interface TusConfig {
  /** `https://<project>.supabase.co`. */
  supabaseUrl: string;
  /** Returns a valid access token; called before every request. */
  getAccessToken(): Promise<string>;
  anonKey: string;
}

/** Seconds to wait between retries while the network is down: quick first, then every 30 seconds for a long time. */
export const RETRY_DELAYS = [0, 1000, 3000, 5000, 10_000, 20_000, ...Array.from({ length: 40 }, () => 30_000)];

export function startTusUpload(
  config: TusConfig,
  input: {
    file: Blob & { name?: string; lastModified?: number };
    bucket: string;
    path: string;
    onStatus: (status: UploadStatus) => void;
    /** Tests use small parts and short waits; the website uses the defaults. */
    partBytes?: number;
    retryDelays?: number[];
  },
): UploadHandle {
  let upload!: Upload;
  let lastPercent = 0;
  let settled = false;
  let offline = false;
  const { file, bucket, path, onStatus } = input;
  const delays = input.retryDelays ?? RETRY_DELAYS;

  const done = new Promise<void>((resolve, reject) => {
    upload = new Upload(file, {
      endpoint: `${config.supabaseUrl}/storage/v1/upload/resumable`,
      retryDelays: delays,
      chunkSize: input.partBytes ?? UPLOAD_PART_BYTES,
      uploadDataDuringCreation: false,
      removeFingerprintOnSuccess: true,
      // The file name of the stored object is new for every upload (AD-31), so it identifies the upload, and "Tải tiếp"
      // after a closed tab finds the saved position of exactly this upload.
      fingerprint: async () => `shuoba-${bucket}/${path}-${file.size}`,
      headers: { apikey: config.anonKey },
      metadata: { bucketName: bucket, objectName: path, contentType: 'video/mp4', cacheControl: '3600' },
      async onBeforeRequest(request) {
        request.setHeader('Authorization', `Bearer ${await config.getAccessToken()}`);
      },
      onShouldRetry(error, retryAttempt) {
        // Any network failure is retried; a refusal from the server (4xx other than a lost session) is not.
        const status = (error as { originalResponse?: { getStatus(): number } }).originalResponse?.getStatus();
        offline = status === undefined;
        onStatus({ percent: lastPercent, waiting: offline });
        return status === undefined || status >= 500 || status === 409 || status === 423 || status === 401 ? retryAttempt < delays.length : false;
      },
      onProgress(sent, total) {
        offline = false;
        lastPercent = total > 0 ? Math.min(100, Math.floor((sent / total) * 100)) : 0;
        onStatus({ percent: lastPercent, waiting: false });
      },
      onSuccess() {
        settled = true;
        onStatus({ percent: 100, waiting: false });
        resolve();
      },
      onError(error) {
        settled = true;
        reject(error);
      },
    });
  });

  // Start from the saved position when a previous try of this very upload exists (E02-REQ-27, E02-REQ-64).
  void upload.findPreviousUploads().then(
    (previous) => {
      const last = previous[0];
      if (last) upload.resumeFromPreviousUpload(last);
      upload.start();
    },
    () => upload.start(),
  );

  // When the network returns, continue at once instead of waiting for the next retry.
  const onOnline = () => {
    if (!settled && offline) {
      offline = false;
      onStatus({ percent: lastPercent, waiting: false });
      upload.start();
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('online', onOnline);
  void done.then(
    () => window.removeEventListener('online', onOnline),
    () => window.removeEventListener('online', onOnline),
  );

  return {
    done,
    async abort() {
      settled = true;
      await upload.abort(false);
    },
  };
}
