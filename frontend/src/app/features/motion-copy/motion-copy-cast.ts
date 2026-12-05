/**
 * Casting for Motion Copy: after pass 1 has tracked everyone in the video, list the people worth
 * casting and turn the user's picks (person → character) into the slots the 3D stage animates.
 * Pure, so it is tested on its own (motion-copy-cast.spec.ts).
 */
import { PersonSummary } from './person-tracker';

/** Characters the 3D stage can animate at once. */
export const MAX_CAST = 2;
/** People in less of the video than this (a passer-by, a false detection) are not offered. */
const MIN_SHARE = 0.03;
/** Most people listed for casting. */
const MAX_LISTED = 6;

export const NO_ROLE = 'none';

export interface CastPerson {
  readonly id: number;
  /** Share of the video's frames the person is in, 0-1. */
  readonly share: number;
  readonly side: 'left' | 'centre' | 'right';
  /** "Person 1 · left · in 92% of the video" */
  readonly label: string;
}

export type CastResult =
  | { ok: true; personIds: number[]; roles: string[] }
  | { ok: false; message: string };

function sideOf(x: number): CastPerson['side'] {
  return x < 0.4 ? 'left' : x > 0.6 ? 'right' : 'centre';
}

/** The people to offer for casting, numbered left to right. `totalFrames` is the frames read in pass 1. */
export function castCandidates(people: readonly PersonSummary[], totalFrames: number): CastPerson[] {
  if (totalFrames <= 0) return [];
  return [...people]
    .map((p) => ({ p, share: Math.min(1, p.frames / totalFrames) }))
    .filter(({ share }) => share >= MIN_SHARE)
    .sort((a, b) => b.share - a.share || a.p.firstT - b.p.firstT)
    .slice(0, MAX_LISTED)
    .sort((a, b) => a.p.meanX - b.p.meanX)
    .map(({ p, share }, i) => {
      const side = sideOf(p.meanX);
      return { id: p.id, share, side, label: `Person ${i + 1} · ${side} · in ${Math.round(share * 100)}% of the video` };
    });
}

/**
 * A starting cast: the two people in the video most get the two chosen characters (left to
 * right, so the first character still goes to whoever is usually on the left), everyone else none.
 */
export function defaultCast(people: readonly CastPerson[], primary: string, secondary: string | null): Record<number, string> {
  const roles = [primary, ...(secondary && secondary !== NO_ROLE ? [secondary] : [])];
  const leads = [...people].sort((a, b) => b.share - a.share).slice(0, roles.length);
  const leftToRight = people.filter((p) => leads.includes(p));
  const cast: Record<number, string> = {};
  for (const p of people) cast[p.id] = NO_ROLE;
  leftToRight.forEach((p, i) => (cast[p.id] = roles[i]));
  return cast;
}

/** The slots to animate, in left-to-right order, or why the picks can't be used. */
export function resolveCast(people: readonly CastPerson[], picks: Readonly<Record<number, string>>): CastResult {
  const chosen = people.filter((p) => (picks[p.id] ?? NO_ROLE) !== NO_ROLE);
  if (chosen.length === 0) return { ok: false, message: 'Pick a character for at least one person.' };
  if (chosen.length > MAX_CAST) {
    return { ok: false, message: `Only ${MAX_CAST} people can be animated at once. Set the others to "Not animated".` };
  }
  return { ok: true, personIds: chosen.map((p) => p.id), roles: chosen.map((p) => picks[p.id]) };
}
