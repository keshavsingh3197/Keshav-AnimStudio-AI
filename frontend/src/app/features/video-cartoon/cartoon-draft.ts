/**
 * The work in progress on Video → Cartoon, kept in this browser (IndexedDB) so nothing is lost on a
 * reload, a click to another page or a closed tab: the video itself, the AI's reading, the script,
 * cast, voices, background, cut-aways, ending and title. The page saves it as you go and offers to carry on.
 *
 * Only this browser holds it; nothing is sent anywhere. Every call fails soft: without IndexedDB
 * (a private window that blocks it) the page just works without drafts.
 */
const DB = 'animstudio-video-cartoon';
const STORE = 'drafts';
const VERSION = 1;
/** One draft: the current piece of work. */
const KEY = 'current';
const VIDEO_KEY = 'current-video';

/** Everything the page needs to carry on where it was, except the video (stored apart, once). */
export interface CartoonDraft {
  /** 2: the script-first page. Drafts of the old motion-copying page (1) are not offered. */
  readonly version: 2;
  readonly savedAt: number;
  readonly fileName: string;
  /** Size and last change of the video, so its copy is written only when it changes. */
  readonly videoTag: string;
  readonly duration: number;
  readonly breakdown: unknown;
  readonly script: unknown;
  readonly heard: unknown;
  readonly voiceMode: string;
  readonly picks: readonly unknown[];
  readonly cutaways: readonly unknown[];
  readonly scene: unknown;
  readonly sceneState: string;
  readonly background: string;
  readonly backdropId: string | null;
  readonly showBanner: boolean;
  readonly title: string;
  readonly tagline: string;
  readonly laughEnding: boolean;
  readonly laughMemeId: string | null;
  readonly laughSoundId: string | null;
  readonly previewT: number;
  readonly wizard: string;
  readonly channelId: string | null;
}

/** The tag of a video file: a new file (or a changed one) has a new tag. */
export function videoTag(file: Blob & { name?: string; lastModified?: number }): string {
  return `${file.name ?? ''}|${file.size}|${file.lastModified ?? 0}`;
}

/** "just now", "5 minutes ago", "2 hours ago", "3 days ago". */
export function savedAgo(savedAt: number, now = Date.now()): string {
  const s = Math.max(0, (now - savedAt) / 1000);
  if (s < 60) return 'just now';
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'} ago`;
  if (s < 3600) return unit(Math.floor(s / 60), 'minute');
  if (s < 86400) return unit(Math.floor(s / 3600), 'hour');
  return unit(Math.floor(s / 86400), 'day');
}

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB, VERSION);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | null> {
  const db = await open();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(req ? (req.result as T) ?? null : null);
      };
      tx.onerror = () => {
        db.close();
        resolve(null);
      };
      tx.onabort = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

/** The saved draft, or null when there is none (or it can't be read). */
export async function loadDraft(): Promise<CartoonDraft | null> {
  const d = await run<CartoonDraft>('readonly', (s) => s.get(KEY));
  const script = d?.script as { lines?: unknown } | null | undefined;
  return d && d.version === 2 && Array.isArray(script?.lines) && Array.isArray(d.picks) ? d : null;
}

export async function loadDraftVideo(): Promise<Blob | null> {
  const v = await run<Blob>('readonly', (s) => s.get(VIDEO_KEY));
  return v instanceof Blob ? v : null;
}

/** Saves the draft; the video too when given (it changed). True when it was written. */
export async function saveDraft(draft: CartoonDraft, video: Blob | null): Promise<boolean> {
  const done = await run<IDBValidKey>('readwrite', (s) => {
    if (video) s.put(video, VIDEO_KEY);
    return s.put(draft, KEY);
  });
  return done !== null;
}

export async function clearDraft(): Promise<void> {
  await run('readwrite', (s) => {
    s.delete(KEY);
    s.delete(VIDEO_KEY);
  });
}
