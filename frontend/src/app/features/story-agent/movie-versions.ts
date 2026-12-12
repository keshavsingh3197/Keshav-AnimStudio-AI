/**
 * Drafts and saved versions of the Live movie's script, so nothing typed is lost. Every script is
 * always kept on this browser (localStorage); when you are signed in it is also kept on your account
 * (movie-script.service.ts), so you, or anyone using the account, can carry on later from any browser.
 *
 * A draft is written by itself a little while after you stop typing, when you make the movie, and
 * before another version is opened; a saved version is one you keep on purpose, with a label. Only
 * drafts beyond the newest few of a movie are pruned; saved versions are never removed.
 * Pure except `readLocalVersions` / `writeLocalVersions`. Tested in movie-versions.spec.ts.
 */

export type VersionKind = 'draft' | 'saved';

export interface ScriptVersion {
  readonly id: string;
  readonly movieId: string;
  readonly title: string;
  readonly kind: VersionKind;
  readonly label: string;
  /** ISO time it was kept. */
  readonly at: string;
  readonly chars: number;
  /** The script (browser versions always carry it; account versions are fetched when opened). */
  readonly script?: string;
  readonly where: 'browser' | 'account';
  /** A browser version that is also kept on the account (so the list shows it once). */
  readonly synced?: boolean;
}

export interface MovieRef {
  readonly movieId: string;
  readonly title: string;
  readonly updatedAt: string;
  readonly versions: number;
  readonly saved: number;
}

export const LOCAL_VERSIONS_KEY = 'story-movie:versions';
export const CURRENT_MOVIE_KEY = 'story-movie:demo:movie';
/** Drafts of one movie kept on this browser. */
export const LOCAL_DRAFTS_KEPT = 30;
/** How long after the last key press a draft is kept, ms. */
export const DRAFT_DELAY_MS = 15_000;

const MOVIE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** The script's [TITLE]: line, when it has one. */
export function titleOfScript(script: string): string | null {
  const m = /^\s*\[TITLE\]:\s*(.+)$/im.exec(script);
  const title = m?.[1].trim();
  return title ? title.slice(0, 200) : null;
}

/** A new movie id: "m-" and ten letters or digits. */
export function newMovieId(random: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 10; i++) s += Math.floor(random() * 36).toString(36);
  return `m-${s}`;
}

export function isMovieId(id: string | null | undefined): id is string {
  return !!id && MOVIE_ID.test(id);
}

/**
 * The browser's versions with `v` added: a draft the same as the movie's newest version is not added
 * again, and only drafts of that movie beyond `draftsKept` are dropped (saved versions never are).
 */
export function addLocalVersion(list: readonly ScriptVersion[], v: ScriptVersion, draftsKept = LOCAL_DRAFTS_KEPT): ScriptVersion[] {
  const sorted = [...list].sort((a, b) => b.at.localeCompare(a.at));
  if (v.kind === 'draft') {
    const newest = sorted.find((x) => x.movieId === v.movieId);
    if (newest && newest.script === v.script) return sorted;
  }
  const next = [v, ...sorted];
  let drafts = 0;
  return next.filter((x) => x.movieId !== v.movieId || x.kind === 'saved' || ++drafts <= draftsKept);
}

/**
 * Browser and account versions of one movie together, newest first. A browser version already kept
 * on the account is shown once, as the account's, once the account's list is there.
 */
export function mergeVersions(local: readonly ScriptVersion[], account: readonly ScriptVersion[], movieId: string): ScriptVersion[] {
  const fromAccount = account.filter((v) => v.movieId === movieId);
  const fromBrowser = local.filter((v) => v.movieId === movieId && !(v.synced && fromAccount.length));
  return [...fromBrowser, ...fromAccount]
    .sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * Every movie: the account's (with their counts) and this browser's, most recently changed first.
 * Browser versions already sent to the account are not counted twice.
 */
export function moviesFrom(versions: readonly ScriptVersion[], account: readonly MovieRef[] = []): MovieRef[] {
  const byId = new Map<string, MovieRef>();
  for (const m of account) byId.set(m.movieId, m);
  for (const v of versions) {
    const was = byId.get(v.movieId);
    if (!was) {
      byId.set(v.movieId, { movieId: v.movieId, title: v.title, updatedAt: v.at, versions: 1, saved: v.kind === 'saved' ? 1 : 0 });
    } else if (v.where === 'browser' && !v.synced) {
      const newer = v.at > was.updatedAt;
      byId.set(v.movieId, {
        movieId: v.movieId, title: newer ? v.title : was.title, updatedAt: newer ? v.at : was.updatedAt,
        versions: was.versions + 1, saved: was.saved + (v.kind === 'saved' ? 1 : 0),
      });
    }
  }
  return [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** A short "12 Dec, 10:42" for a version's time. */
export function versionTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export type VersionFilter = 'all' | 'saved' | 'draft';

/** How many versions one page of the list shows. */
export const VERSIONS_PAGE = 8;

/** The versions shown for a filter and a search (matched against the name, title and time, case ignored). */
export function filterVersions(list: readonly ScriptVersion[], filter: VersionFilter, query: string): ScriptVersion[] {
  const q = query.trim().toLowerCase();
  return list.filter((v) =>
    (filter === 'all' || v.kind === filter)
    && (!q || `${v.label} ${v.title} ${versionTime(v.at)}`.toLowerCase().includes(q)));
}

/** The browser's versions without one version. */
export function withoutVersion(list: readonly ScriptVersion[], id: string): ScriptVersion[] {
  return list.filter((v) => v.id !== id);
}

/** The browser's versions without any of one movie. */
export function withoutMovie(list: readonly ScriptVersion[], movieId: string): ScriptVersion[] {
  return list.filter((v) => v.movieId !== movieId);
}

/** The browser's versions with one renamed or kept as saved (a saved version always has a name). */
export function withChange(list: readonly ScriptVersion[], id: string, kind: VersionKind, label: string): ScriptVersion[] {
  const name = label.trim().slice(0, 120);
  return list.map((v) => (v.id !== id ? v : { ...v, kind, label: kind === 'saved' ? name || 'Saved version' : '' }));
}

/** The browser's versions with every version of one movie given a new title. */
export function withMovieTitle(list: readonly ScriptVersion[], movieId: string, title: string): ScriptVersion[] {
  const name = title.trim().slice(0, 200);
  return name ? list.map((v) => (v.movieId === movieId ? { ...v, title: name } : v)) : [...list];
}

/** The versions kept on this browser; anything unreadable is left out. */
export function readLocalVersions(storage: Pick<Storage, 'getItem'> = localStorage): ScriptVersion[] {
  try {
    const raw = JSON.parse(storage.getItem(LOCAL_VERSIONS_KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((v): v is ScriptVersion =>
      !!v && typeof v === 'object' && typeof v.id === 'string' && isMovieId(v.movieId) && typeof v.script === 'string'
      && (v.kind === 'draft' || v.kind === 'saved') && typeof v.at === 'string')
      .map((v) => ({ ...v, where: 'browser' as const, title: String(v.title ?? ''), label: String(v.label ?? ''), chars: v.script!.length }));
  } catch {
    return [];
  }
}

/**
 * Keeps the versions on this browser. When the browser is full, the oldest drafts go first until it
 * fits (saved versions are kept); returns what was written.
 */
export function writeLocalVersions(list: readonly ScriptVersion[], storage: Pick<Storage, 'setItem'> = localStorage): ScriptVersion[] {
  let keep = [...list].sort((a, b) => b.at.localeCompare(a.at));
  for (;;) {
    try {
      storage.setItem(LOCAL_VERSIONS_KEY, JSON.stringify(keep));
      return keep;
    } catch {
      const oldestDraft = keep.map((v) => v.kind).lastIndexOf('draft');
      if (oldestDraft < 0) return keep;
      keep = keep.filter((_, i) => i !== oldestDraft);
    }
  }
}
