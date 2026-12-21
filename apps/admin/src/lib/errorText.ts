import { ApiError } from './api.ts';
import { errorMessages, lockedOutMessage } from '../i18n/vi.ts';

/** Vietnamese text for any thrown value. */
export function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'LOCKED_OUT' && error.retryAfterSeconds !== undefined) {
      const minutes = String(Math.max(1, Math.ceil(error.retryAfterSeconds / 60)));
      return lockedOutMessage.replace('{minutes}', minutes);
    }
    return errorMessages[error.code];
  }
  return errorMessages.INTERNAL_ERROR;
}
