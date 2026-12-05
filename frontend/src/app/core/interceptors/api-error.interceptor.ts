import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { ApiError } from '../models/api.models';

/** The shapes an error body can take: ApiResponse, ValidationProblemDetails or ProblemDetails. */
interface ErrorBody {
  errors?: Partial<ApiError>[] | Record<string, unknown>;
  message?: string;
  title?: string;
  detail?: string;
}

/** A failed call, already reduced to something worth showing a user. */
export class ApiFailure extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    /** What the user can do about it, when the API knows. */
    readonly hint?: string,
    /** The underlying tool's own error line, for a "technical details" disclosure. */
    readonly detail?: string,
  ) {
    super(message);
    this.name = 'ApiFailure';
  }
}

/**
 * Turns every transport-level failure into an {@link ApiFailure}.
 *
 * The backend answers errors in the same envelope as successes, so the readable message is
 * always in the body. Unwrapping it here means no component has to know that, and none of
 * them can accidentally surface a raw status code instead.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(catchError((error: unknown) =>
    from(readBlobBody(error)).pipe(switchMap((readable) => throwError(() => describe(readable))))));

/**
 * A request for a file (responseType 'blob') gets its error envelope as a Blob too, which
 * would hide the message. Reads it back into JSON; anything unreadable is left as it was.
 */
async function readBlobBody(error: unknown): Promise<unknown> {
  if (!(error instanceof HttpErrorResponse) || !(error.error instanceof Blob)) return error;
  try {
    const body: unknown = JSON.parse(await error.error.text());
    return new HttpErrorResponse({
      error: body, status: error.status, statusText: error.statusText, headers: error.headers, url: error.url ?? undefined,
    });
  } catch {
    return error;
  }
}

function describe(error: unknown): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiFailure('Something went wrong.', 'unknown', 0);
  }

  // Status 0 is the browser refusing to connect at all - almost always a stopped API.
  if (error.status === 0) {
    return new ApiFailure(
      'Could not reach the API. Is the backend running?', 'offline', 0);
  }

  const body: unknown = error.error;

  if (body && typeof body === 'object') {
    const o = body as ErrorBody;
    // Standard ApiResponse<T> where errors is an array of { message, code }
    if (Array.isArray(o.errors) && o.errors.length > 0) {
      const first = o.errors[0];
      return new ApiFailure(
        first.message || 'Request failed.', first.code || 'error', error.status,
        first.hint || undefined, first.detail || undefined);
    }
    // Standard ASP.NET Core ValidationProblemDetails: { errors: { field: [msg, ...] } }
    if (o.errors && typeof o.errors === 'object' && !Array.isArray(o.errors)) {
      const entries = Object.entries(o.errors);
      if (entries.length > 0) {
        const [, val] = entries[0];
        const msg = Array.isArray(val) && val.length > 0 ? val[0] : String(val);
        return new ApiFailure(msg, 'validation_error', error.status);
      }
    }
    if (o.message) return new ApiFailure(o.message, 'error', error.status);
    if (o.title) return new ApiFailure(o.title, 'error', error.status);
    if (o.detail) return new ApiFailure(o.detail, 'error', error.status);
  }

  if (typeof body === 'string' && body.trim()) {
    return new ApiFailure(body.trim(), 'error', error.status);
  }

  return new ApiFailure('Something went wrong.', 'error', error.status);
}
