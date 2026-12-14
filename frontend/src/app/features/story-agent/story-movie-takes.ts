import { KeyValueDb } from '../../core/utils/key-value-db';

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

const takesDb = new KeyValueDb(DB, STORE, VERSION);

/** The key of one line's take in one story. */
export function takeKey(runId: string, lineId: string): string {
  return `${runId}|${lineId}`;
}

/** Every take of a story, by line id. */
export async function loadTakes(runId: string): Promise<Map<string, Blob>> {
  const prefix = `${runId}|`;
  const out = new Map<string, Blob>();
  const db = await takesDb.open();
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
  await takesDb.run('readwrite', (s) => s.put(take, takeKey(runId, lineId)));
}

export async function deleteTake(runId: string, lineId: string): Promise<void> {
  await takesDb.run('readwrite', (s) => s.delete(takeKey(runId, lineId)));
}

/** Your own background pictures, per scene: kept beside the takes under a key their prefix never matches. */
function backdropKey(runId: string, scene: number): string {
  return `${runId}#bg|${scene}`;
}

export async function saveBackdrop(runId: string, scene: number, picture: Blob): Promise<void> {
  await takesDb.run('readwrite', (s) => s.put(picture, backdropKey(runId, scene)));
}

export async function loadBackdrop(runId: string, scene: number): Promise<Blob | null> {
  const value = await takesDb.run<unknown>('readonly', (s) => s.get(backdropKey(runId, scene)));
  return value instanceof Blob ? value : null;
}

export async function deleteBackdrop(runId: string, scene: number): Promise<void> {
  await takesDb.run('readwrite', (s) => s.delete(backdropKey(runId, scene)));
}

/** Artwork you imported for a character: 'picture' for the 2D movie, 'model' (a .glb) for the 3D movie. */
export type OwnArtKind = 'picture' | 'model';

/** Kept beside the takes and backdrops, under a key neither of their prefixes matches. `name` is the character's normalised name. */
function ownArtKey(runId: string, kind: OwnArtKind, name: string): string {
  return `${runId}#${kind === 'picture' ? 'ch' : '3d'}|${name}`;
}

export async function saveOwnArt(runId: string, kind: OwnArtKind, name: string, file: Blob): Promise<void> {
  await takesDb.run('readwrite', (s) => s.put(file, ownArtKey(runId, kind, name)));
}

export async function loadOwnArt(runId: string, kind: OwnArtKind, name: string): Promise<Blob | null> {
  const value = await takesDb.run<unknown>('readonly', (s) => s.get(ownArtKey(runId, kind, name)));
  return value instanceof Blob ? value : null;
}

export async function deleteOwnArt(runId: string, kind: OwnArtKind, name: string): Promise<void> {
  await takesDb.run('readwrite', (s) => s.delete(ownArtKey(runId, kind, name)));
}
