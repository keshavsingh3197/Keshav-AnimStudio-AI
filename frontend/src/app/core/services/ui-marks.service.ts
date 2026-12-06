import { Injectable, signal } from '@angular/core';

export type UiItemMark = 'ready' | 'review' | 'priority' | 'done';

export interface UiItemMarkMeta {
  readonly id: UiItemMark;
  readonly label: string;
  readonly tone: 'ok' | 'warn' | 'err' | 'brand';
  readonly icon: string;
  readonly description: string;
}

export const UI_ITEM_MARK_ORDER: readonly UiItemMark[] = ['ready', 'review', 'priority', 'done'];

export const UI_ITEM_MARK_META: Readonly<Record<UiItemMark, UiItemMarkMeta>> = {
  ready: {
    id: 'ready',
    label: 'Ready',
    tone: 'ok',
    icon: '✓',
    description: 'Ready for next step or publish',
  },
  review: {
    id: 'review',
    label: 'Review',
    tone: 'warn',
    icon: '◔',
    description: 'Needs review or quick check',
  },
  priority: {
    id: 'priority',
    label: 'Priority',
    tone: 'err',
    icon: '⚑',
    description: 'High-priority item to work on first',
  },
  done: {
    id: 'done',
    label: 'Done',
    tone: 'brand',
    icon: '✔',
    description: 'Completed and verified',
  },
};

const STORAGE_KEY = 'animstudio.ui.marks.v1';
const VALID_MARKS = new Set<string>(UI_ITEM_MARK_ORDER);

interface PersistedMarksState {
  starred?: Record<string, string[]>;
  marks?: Record<string, Record<string, string>>;
}

/**
 * Signal-backed, localStorage-persisted bookmark/favorite & workflow status marker service.
 *
 * Works across any studio collection (`projects`, `scenes`, `characters`, `assets`, `videos`,
 * `stories`, `story-series`, `cartoons`, `vault-characters`, `vault-backgrounds`, `songs`,
 * `effects`, `clip-templates`, `logs`, `source-links`, `publish-items`, `live-presets`, etc.).
 *
 * All read methods subscribe to an internal signal version counter so Angular templates and
 * `computed()` selectors stay reactively synchronized.
 */
@Injectable({ providedIn: 'root' })
export class UiMarksService {
  private readonly starredByScope = new Map<string, Set<string>>();
  private readonly marksByScope = new Map<string, Map<string, UiItemMark>>();
  private readonly version = signal(0);

  constructor() {
    this.hydrate();
  }

  /** Whether an item is starred/bookmarked in the given scope (reactive). */
  isStarred(scope: string, id: string): boolean {
    this.version();
    if (!scope || !id) return false;
    return this.starredByScope.get(scope)?.has(id) ?? false;
  }

  /** Toggles an item's starred state and returns the new boolean value. */
  toggleStar(scope: string, id: string): boolean {
    if (!scope || !id) return false;
    const set = this.ensureStarSet(scope);
    const next = !set.has(id);
    if (next) {
      set.add(id);
    } else {
      set.delete(id);
      if (set.size === 0) this.starredByScope.delete(scope);
    }
    this.commit();
    return next;
  }

  /** Explicitly sets an item's starred state. */
  setStarred(scope: string, id: string, starred: boolean): void {
    if (!scope || !id) return;
    const current = this.starredByScope.get(scope)?.has(id) ?? false;
    if (current === starred) return;
    if (starred) {
      this.ensureStarSet(scope).add(id);
    } else {
      const set = this.starredByScope.get(scope);
      set?.delete(id);
      if (set && set.size === 0) this.starredByScope.delete(scope);
    }
    this.commit();
  }

  /** Number of starred items in the given scope (reactive). */
  starredCount(scope: string): number {
    this.version();
    if (!scope) return 0;
    return this.starredByScope.get(scope)?.size ?? 0;
  }

  /** Snapshot set of starred item IDs in the given scope (reactive). */
  starredIds(scope: string): ReadonlySet<string> {
    this.version();
    if (!scope) return new Set<string>();
    const set = this.starredByScope.get(scope);
    return set ? new Set<string>(set) : new Set<string>();
  }

  /** Workflow status mark for an item in the given scope, or `null` if unmarked (reactive). */
  getMark(scope: string, id: string): UiItemMark | null {
    this.version();
    if (!scope || !id) return null;
    return this.marksByScope.get(scope)?.get(id) ?? null;
  }

  /** Sets or clears (`null`) the workflow status mark for an item. */
  setMark(scope: string, id: string, mark: UiItemMark | null): void {
    if (!scope || !id) return;
    if (mark === null) {
      const map = this.marksByScope.get(scope);
      if (!map || !map.has(id)) return;
      map.delete(id);
      if (map.size === 0) this.marksByScope.delete(scope);
      this.commit();
      return;
    }
    if (!VALID_MARKS.has(mark)) return;
    const map = this.ensureMarkMap(scope);
    if (map.get(id) === mark) return;
    map.set(id, mark);
    this.commit();
  }

  /** Cycles an item through `ready → review → priority → done → null` and returns the new mark. */
  cycleMark(scope: string, id: string): UiItemMark | null {
    if (!scope || !id) return null;
    const current = this.marksByScope.get(scope)?.get(id) ?? null;
    const idx = current === null ? -1 : UI_ITEM_MARK_ORDER.indexOf(current);
    const next: UiItemMark | null =
      idx + 1 < UI_ITEM_MARK_ORDER.length ? UI_ITEM_MARK_ORDER[idx + 1] : null;
    this.setMark(scope, id, next);
    return next;
  }

  /** Number of distinct items in a scope that are starred OR have a workflow mark (reactive). */
  markedCount(scope: string): number {
    this.version();
    if (!scope) return 0;
    const stars = this.starredByScope.get(scope);
    const marks = this.marksByScope.get(scope);
    if (!stars && !marks) return 0;
    if (!marks || marks.size === 0) return stars?.size ?? 0;
    if (!stars || stars.size === 0) return marks.size;
    const union = new Set<string>(stars);
    for (const id of marks.keys()) union.add(id);
    return union.size;
  }

  /** Whether an item is starred OR has a workflow mark (reactive). */
  hasAnyMark(scope: string, id: string): boolean {
    this.version();
    if (!scope || !id) return false;
    return (
      (this.starredByScope.get(scope)?.has(id) ?? false) ||
      (this.marksByScope.get(scope)?.has(id) ?? false)
    );
  }

  /** Clears all stars and workflow marks for the given scope. */
  clearScope(scope: string): void {
    if (!scope) return;
    const hadStars = this.starredByScope.delete(scope);
    const hadMarks = this.marksByScope.delete(scope);
    if (hadStars || hadMarks) {
      this.commit();
    }
  }

  private ensureStarSet(scope: string): Set<string> {
    let set = this.starredByScope.get(scope);
    if (!set) {
      set = new Set<string>();
      this.starredByScope.set(scope, set);
    }
    return set;
  }

  private ensureMarkMap(scope: string): Map<string, UiItemMark> {
    let map = this.marksByScope.get(scope);
    if (!map) {
      map = new Map<string, UiItemMark>();
      this.marksByScope.set(scope, map);
    }
    return map;
  }

  private commit(): void {
    this.persist();
    this.version.update((v) => v + 1);
  }

  private hydrate(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedMarksState | null;
      if (!parsed || typeof parsed !== 'object') return;

      if (parsed.starred && typeof parsed.starred === 'object') {
        for (const [scope, ids] of Object.entries(parsed.starred)) {
          if (!scope || !Array.isArray(ids)) continue;
          const clean = ids.filter((id): id is string => typeof id === 'string' && id.length > 0);
          if (clean.length > 0) this.starredByScope.set(scope, new Set(clean));
        }
      }

      if (parsed.marks && typeof parsed.marks === 'object') {
        for (const [scope, entries] of Object.entries(parsed.marks)) {
          if (!scope || !entries || typeof entries !== 'object') continue;
          const map = new Map<string, UiItemMark>();
          for (const [id, mark] of Object.entries(entries)) {
            if (id && typeof mark === 'string' && VALID_MARKS.has(mark)) {
              map.set(id, mark as UiItemMark);
            }
          }
          if (map.size > 0) this.marksByScope.set(scope, map);
        }
      }
    } catch {
      // Ignore corrupt or unavailable localStorage gracefully.
    }
  }

  private persist(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const starred: Record<string, string[]> = {};
      for (const [scope, set] of this.starredByScope.entries()) {
        if (set.size > 0) starred[scope] = Array.from(set);
      }

      const marks: Record<string, Record<string, UiItemMark>> = {};
      for (const [scope, map] of this.marksByScope.entries()) {
        if (map.size > 0) {
          const obj: Record<string, UiItemMark> = {};
          for (const [id, mark] of map.entries()) obj[id] = mark;
          marks[scope] = obj;
        }
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify({ starred, marks }));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }
}
