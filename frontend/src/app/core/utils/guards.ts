/**
 * Checks for data read from outside the code (local storage, an imported file, the server, an AI reply), shared by
 * every page so they all treat "not an object" the same way.
 */

/** True for a plain object: not null, not an array. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The value when it is a plain object, else an empty one, so fields can be read without further checks. */
export function asRecord<T = unknown>(value: unknown): Record<string, T> {
  return isRecord(value) ? (value as Record<string, T>) : {};
}
