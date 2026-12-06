/**
 * Picking from long lists on the Video → Cartoon page: the app suggests a meme and a laugh from the
 * Effects library by their tags, and the pop-ups page through backgrounds and memes with a search.
 */

/** What the suggestions look at in a library item. */
export interface Pickable {
  readonly id: string;
  readonly name: string;
  readonly tags?: readonly string[];
  readonly favorite?: boolean;
  readonly useCount?: number;
}

const LAUGH_WORDS = ['laugh', 'laughing', 'rofl', 'lol', 'haha', 'hasi', 'hansi', 'giggle', 'hilarious', 'funny'];
const COMEDY_WORDS = ['comedy', 'meme', 'reaction', 'funny', 'shock', 'surprised', 'twist', 'roast', ...LAUGH_WORDS];

const words = (p: Pickable): string[] => [
  ...(p.tags ?? []).map((t) => t.toLowerCase()),
  ...p.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),
];

function score(p: Pickable, wanted: readonly string[]): number {
  const w = words(p);
  const hits = wanted.filter((x) => w.some((y) => y === x || y.startsWith(x))).length;
  if (hits === 0) return 0;
  return hits * 10 + (p.favorite ? 5 : 0) + Math.min(5, (p.useCount ?? 0) / 4);
}

function best<T extends Pickable>(items: readonly T[], wanted: readonly string[]): T | null {
  let top: T | null = null;
  let topScore = 0;
  for (const item of items) {
    const s = score(item, wanted);
    if (s > topScore) {
      top = item;
      topScore = s;
    }
  }
  return top;
}

/** The library item that reads most like a laugh (tags or name), or null when none does. */
export function suggestLaugh<T extends Pickable>(items: readonly T[]): T | null {
  return best(items, LAUGH_WORDS);
}

/** The meme that suits a comedy cut-away best: comedy and laugh tags, then favourites and use. */
export function suggestMeme<T extends Pickable>(items: readonly T[]): T | null {
  return best(items, COMEDY_WORDS) ?? [...items].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || (b.useCount ?? 0) - (a.useCount ?? 0))[0] ?? null;
}

export interface Page<T> {
  readonly items: readonly T[];
  /** 0-based, clamped to the pages there are. */
  readonly page: number;
  readonly pages: number;
  readonly total: number;
}

/** One page of the items whose name (or tags) contain the query, `size` per page. */
export function pageOf<T extends { readonly name: string; readonly tags?: readonly string[] }>(
  items: readonly T[], query: string, page: number, size: number,
): Page<T> {
  const q = query.trim().toLowerCase();
  const found = q
    ? items.filter((i) => i.name.toLowerCase().includes(q) || (i.tags ?? []).some((t) => t.toLowerCase().includes(q)))
    : items;
  const pages = Math.max(1, Math.ceil(found.length / size));
  const at = Math.max(0, Math.min(pages - 1, page));
  return { items: found.slice(at * size, at * size + size), page: at, pages, total: found.length };
}

/** A readable name for a file-named background ("02_temple_e0d0fac8_2K.jpg" → "Temple"). */
export function tidyName(name: string): string {
  const base = name.replace(/\.(png|jpe?g|webp|gif)/gi, '');
  const cleaned = base
    .split(/[_\-\s]+/)
    .filter((part) => part && !/^\d+$/.test(part) && !/^[0-9a-f]{6,}$/i.test(part) && !/^\d+k$/i.test(part))
    .join(' ')
    .trim();
  const text = cleaned || base;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
