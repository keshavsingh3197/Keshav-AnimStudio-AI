/** A copy of an object without the given keys (the rest-spread omit idiom, without leaving unused bindings). */
export function omitKeys<T extends object, K extends keyof T>(source: T, ...keys: K[]): Omit<T, K> {
  const copy: Partial<T> = { ...source };
  for (const key of keys) delete copy[key];
  return copy as Omit<T, K>;
}
