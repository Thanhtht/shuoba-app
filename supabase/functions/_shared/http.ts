import { makeError, type ErrorCode } from '../../../packages/shared/src/errors.ts';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  INVALID_CREDENTIALS: 401,
  LOCKED_OUT: 429,
  WRONG_APP: 403,
  ACCOUNT_LOCKED: 403,
  SESSION_ENDED: 401,
  PASSWORD_TOO_SHORT: 422,
  PASSWORD_SAME_AS_OLD: 422,
  USERNAME_INVALID: 422,
  USERNAME_TAKEN: 409,
  PHONE_INVALID: 422,
  PHONE_TAKEN: 409,
  FULL_NAME_REQUIRED: 422,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFIRMATION_MISMATCH: 422,
  BAD_REQUEST: 400,
  LESSON_EMPTY: 422,
  LAST_CONTENT: 422,
  LESSON_WAS_PUBLISHED: 409,
  ORDER_CHANGED: 409,
  NOTES_CHANGED: 409,
  COURSE_HIDDEN: 422,
  UPLOAD_IN_PROGRESS: 409,
  VIDEO_TOO_LARGE: 413,
  VIDEO_FILE_MISSING: 422,
  VOCABULARY_INVALID: 422,
  QUESTION_INVALID: 422,
  LESSON_LOCKED: 409,
  LESSON_HAS_QUESTIONS: 409,
  QUESTIONS_CHANGED: 409,
  AUDIO_FILE_MISSING: 422,
  TTS_LIMIT_REACHED: 429,
  INTERNAL_ERROR: 500,
};

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/** Error response in the spine format { code, message }. */
export function errorResponse(code: ErrorCode, extra?: { retry_after_seconds?: number }): Response {
  return jsonResponse(STATUS_BY_CODE[code], makeError(code, extra));
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Parses a JSON object body; returns null when the body is not a JSON object. */
export async function readJsonObject(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return body !== null && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function bearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1] ?? null;
}

/** JSON log line. Callers must never pass passwords or tokens. */
export function logEvent(event: string, fields: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ event, ...fields }));
}
