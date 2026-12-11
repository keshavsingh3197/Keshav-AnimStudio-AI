/**
 * Which of a character's drawn views to use when it turns: its own three-quarter view, the other
 * one mirrored, or the front. Pure: tested in cartoon-facing.spec.ts.
 */
import { PuppetFacing } from './cartoon-puppet';

/** A full turn around the feet: front 0, right 90, back 180, left 270 degrees. */
export function turnView(yaw: number): { turn: number; rear: boolean; width: number } {
  const radians = (((yaw % 360) + 360) % 360) * Math.PI / 180;
  const cosine = Math.cos(radians);
  return { turn: Math.sin(radians), rear: cosine < -1e-6, width: 0.45 + 0.55 * Math.abs(cosine) };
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
