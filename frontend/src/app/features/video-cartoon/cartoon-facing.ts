/**
 * Which way each character looks, so people in a conversation look at each other instead of the
 * camera: a listener turns to whoever is talking (or talked last), and a speaker turns to the
 * person they're answering (who talked last before them), or the nearest person when nobody has
 * yet. Someone alone on screen looks at the camera.
 *
 * Decided from the speaker turns the face tracks already hold, and only from them, so the preview
 * and the render always agree. Pure: tested in cartoon-facing.spec.ts.
 */
import { PuppetFacing } from './cartoon-puppet';
import { FaceTrack } from './cartoon-track';

/** Someone who talked longer ago than this doesn't count as the one being answered or listened to. */
export const TURN_MEMORY_SEC = 10;

/**
 * When the person last talked at or before `t` (seconds), or null when not within `memory` seconds.
 * Samples are in time order, so this is a binary search then a short walk back.
 */
export function lastTalkBefore(track: FaceTrack, t: number, memory = TURN_MEMORY_SEC): number | null {
  const s = track.samples;
  let lo = 0, hi = s.length - 1, at = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (s[m].t <= t) {
      at = m;
      lo = m + 1;
    } else hi = m - 1;
  }
  for (let i = at; i >= 0 && t - s[i].t <= memory; i--) {
    if (track.talking[i]) return s[i].t;
  }
  return null;
}

export interface FacingPerson {
  readonly id: number;
  /** Where the character stands across the frame, px. */
  readonly x: number;
  readonly talking: boolean;
  /** When they last talked (lastTalkBefore), null when not lately. */
  readonly lastTalk: number | null;
}

/** Which way `self` looks at the others on stage. */
export function facingFor(self: FacingPerson, people: readonly FacingPerson[]): PuppetFacing {
  const others = people.filter((p) => p.id !== self.id);
  if (others.length === 0) return 'front';

  const latest = (list: readonly FacingPerson[]) =>
    list.reduce<FacingPerson | null>((best, p) => (p.lastTalk !== null && (!best || p.lastTalk > best.lastTalk!) ? p : best), null);
  const nearest = () => others.reduce((best, p) => (Math.abs(p.x - self.x) < Math.abs(best.x - self.x) ? p : best));

  const target = self.talking
    ? latest(others) ?? nearest()
    : others.find((p) => p.talking) ?? latest(others) ?? nearest();
  if (Math.abs(target.x - self.x) < 1) return 'front';
  return target.x < self.x ? 'left' : 'right';
}

/**
 * The view to draw for a wished facing, from the views the character has: a missing right view is
 * the left one mirrored (and the other way round); with neither, the front.
 */
export function viewFor(wish: PuppetFacing, has: ReadonlySet<PuppetFacing>): { view: PuppetFacing; mirrored: boolean } {
  if (has.has(wish)) return { view: wish, mirrored: false };
  const other: PuppetFacing | null = wish === 'left' ? 'right' : wish === 'right' ? 'left' : null;
  if (other && has.has(other)) return { view: other, mirrored: true };
  return { view: 'front', mirrored: false };
}
