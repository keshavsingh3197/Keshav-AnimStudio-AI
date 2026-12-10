/**
 * How a character's mood and personality dials (their design sheet, 0-100, 50 the middle) change
 * the way they act, on top of what the script asks for:
 *  - energy: how fast they move and how big their gestures are;
 *  - cheerful: a lively bounce when they speak, or a smaller, slower, droopier way of moving;
 *  - temper: a sharp pointing hand when they speak with no gesture of their own;
 *  - warmth: an open, explaining hand while speaking, or a stiffer one;
 *  - confidence: hands on hips while others talk, or small, close-in gestures.
 * Pure; tested in cartoon-traits.spec.ts.
 */
import { Acting } from './cartoon-act';

export type Traits = Readonly<Record<string, number>>;

/** Which end a dial is at: 1 high, -1 low, 0 near the middle. The same mark the voice uses (CharacterTraits.Marked). */
export function end(traits: Traits | null | undefined, id: string): -1 | 0 | 1 {
  const v = traits?.[id];
  if (v === undefined) return 0;
  return v >= 70 ? 1 : v <= 30 ? -1 : 0;
}

/** How far a dial is from the middle, -1 to 1. */
const lean = (traits: Traits | null | undefined, id: string): number =>
  Math.max(-1, Math.min(1, ((traits?.[id] ?? 50) - 50) / 50));

export interface TraitActing {
  /** The acting, its gesture and strength changed by the dials. */
  readonly act: Acting;
  /** The time the idle and gesture motion are read at: sooner for a lively character, later for a slow one. */
  readonly t: number;
}

/** The acting at `t` as this character does it. With no dials set it is the acting unchanged. */
export function actWithTraits(act: Acting, traits: Traits | null | undefined, t: number): TraitActing {
  if (!traits || Object.keys(traits).length === 0) return { act, t };
  const energy = lean(traits, 'energy');
  const cheer = lean(traits, 'cheerful');
  const pace = Math.max(0.6, 1 + 0.35 * energy + 0.1 * cheer);
  let gesture = act.gesture;
  let strength = act.strength;
  if (act.speaking && gesture === 'none') {
    if (end(traits, 'temper') > 0) gesture = 'point';
    else if (end(traits, 'warmth') > 0) gesture = 'explain';
    if (gesture !== 'none') strength = 0.7;
  }
  if (!act.speaking && gesture === 'none' && end(traits, 'confidence') > 0) {
    gesture = 'hands-on-hips';
    strength = 0.8;
  }
  const size = 1 + 0.25 * energy + 0.15 * lean(traits, 'confidence') + 0.1 * cheer - (end(traits, 'warmth') < 0 ? 0.15 : 0);
  strength = Math.max(0, Math.min(1.25, strength * Math.max(0.5, size)));
  const bounce = act.speaking && end(traits, 'cheerful') > 0 ? act.bounce + 0.008 * Math.max(0, Math.sin(t * 9)) : act.bounce;
  return { act: { ...act, gesture, strength, bounce }, t: t * pace };
}
