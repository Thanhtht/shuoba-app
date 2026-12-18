import { ApiError } from './api.ts';
import { errorMessages } from '../i18n/vi.ts';

/** Vietnamese text for any thrown value. */
export function errorText(error: unknown): string {
  if (error instanceof ApiError) return errorMessages[error.code];
  return errorMessages.INTERNAL_ERROR;
}
