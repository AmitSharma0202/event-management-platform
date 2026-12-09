import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export function extractApiErrorMessage(err: HttpErrorResponse, fallback: string): string {
  if (err.status === 0) {
    return `Unable to reach the server (${environment.apiUrl}). Ensure the backend API is running and accessible.`;
  }

  const body = err.error;

  if (typeof body === 'string' && body.trim().length > 0) {
    return body.trim();
  }

  if (body && typeof body === 'object') {
    if (typeof body.message === 'string' && body.message.trim().length > 0) {
      return body.message.trim();
    }

    if (body.errors && typeof body.errors === 'object') {
      const messages = Object.values(body.errors as Record<string, string[] | string>)
        .flatMap((entry) => (Array.isArray(entry) ? entry : [entry]))
        .filter((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0);

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    if (typeof body.title === 'string' && body.title.trim().length > 0) {
      return body.title.trim();
    }
  }

  if (err.message) {
    return err.message;
  }

  return fallback;
}
