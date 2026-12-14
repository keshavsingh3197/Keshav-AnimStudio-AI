/**
 * The sentence to show for a failed request or action: the error's own message (an ApiFailure is an Error, so the
 * server's friendly text comes through), else a plain fallback. One copy for every page.
 */
export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.';
}
