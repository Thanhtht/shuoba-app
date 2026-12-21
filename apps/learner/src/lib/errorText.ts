import { ApiError } from './api.ts';
import { errorMessages, fill, lockedOutMessage } from '../i18n/vi.ts';

/** Vietnamese text for any thrown value. */
export function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'LOCKED_OUT' && error.retryAfterSeconds !== undefined) {
      return fill(lockedOutMessage, { minutes: String(Math.max(1, Math.ceil(error.retryAfterSeconds / 60))) });
    }
    return errorMessages[error.code];
  }
  return errorMessages.INTERNAL_ERROR;
}
