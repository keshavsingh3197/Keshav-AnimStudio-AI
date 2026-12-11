/**
 * The lines you record in your own voice for a story's live movie, kept in this browser
 * (IndexedDB) so they survive a reload. Each take is the raw recording; the character's voice
 * (child, elder, divine…) is put on it as it plays, so changing a voice never needs a re-record.
 *
 * Nothing is uploaded. Every call fails soft: without IndexedDB the takes last only for the page.
 */
const DB = 'animstudio-story-movie';
const STORE = 'takes';
const VERSION = 1;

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
      const done = (value: T | null) => {
        db.close();
        resolve(value);
      };
      tx.oncomplete = () => done(req ? (req.result as T) ?? null : null);
      tx.onerror = () => done(null);
      tx.onabort = () => done(null);
    } catch {
      db.close();
      resolve(null);
    }
  });
}

/** The key of one line's take in one story. */
export function takeKey(runId: string, lineId: string): string {
  return `${runId}|${lineId}`;
}

/** Every take of a story, by line id. */
export async function loadTakes(runId: string): Promise<Map<string, Blob>> {
  const prefix = `${runId}|`;
  const out = new Map<string, Blob>();
  const db = await open();
  if (!db) return out;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor(IDBKeyRange.bound(prefix, `${prefix}\uffff`));
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        if (cursor.value instanceof Blob) out.set(String(cursor.key).slice(prefix.length), cursor.value);
        cursor.continue();
      };
      tx.oncomplete = () => {
        db.close();
        resolve(out);
      };
      tx.onerror = () => {
        db.close();
        resolve(out);
      };
    } catch {
      db.close();
      resolve(out);
    }
  });
}

export async function saveTake(runId: string, lineId: string, take: Blob): Promise<void> {
  await run('readwrite', (s) => s.put(take, takeKey(runId, lineId)));
}

export async function deleteTake(runId: string, lineId: string): Promise<void> {
  await run('readwrite', (s) => s.delete(takeKey(runId, lineId)));
}

/** Your own background pictures, per scene: kept beside the takes under a key their prefix never matches. */
function backdropKey(runId: string, scene: number): string {
  return `${runId}#bg|${scene}`;
}

export async function saveBackdrop(runId: string, scene: number, picture: Blob): Promise<void> {
  await run('readwrite', (s) => s.put(picture, backdropKey(runId, scene)));
}

export async function loadBackdrop(runId: string, scene: number): Promise<Blob | null> {
  const value = await run<unknown>('readonly', (s) => s.get(backdropKey(runId, scene)));
  return value instanceof Blob ? value : null;
}

export async function deleteBackdrop(runId: string, scene: number): Promise<void> {
  await run('readwrite', (s) => s.delete(backdropKey(runId, scene)));
}
