/**
 * A small key-value store in this browser (IndexedDB), for pages that keep drafts, recordings or pictures locally.
 * Nothing is uploaded. Every call fails soft: without IndexedDB (a private window, an old browser) it resolves null
 * and the page carries on with what it holds in memory.
 */
export class KeyValueDb {
  constructor(
    private readonly name: string,
    private readonly store: string,
    private readonly version = 1,
  ) {}

  /** Opens the database, creating the store on first use; null when the browser refuses. */
  open(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        const req = indexedDB.open(this.name, this.version);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(this.store)) req.result.createObjectStore(this.store);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  /** Runs one request in its own transaction and resolves its result once the transaction completes; null on failure. */
  async run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | null> {
    const db = await this.open();
    if (!db) return null;
    return new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(this.store, mode);
        const req = work(tx.objectStore(this.store));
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
}
