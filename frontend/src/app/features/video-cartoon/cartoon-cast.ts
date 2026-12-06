/**
 * Video → Cartoon, step 2: who plays whom. The channel's fixed cast is used in its own order, the
 * main character first, against the people of the video in order of screen time: the person on
 * screen the longest gets the main character, the next one the next cast member, and so on.
 * Everyone keeps a different character, so two people never turn into the same one.
 *
 * Pure. Tested in cartoon-cast.spec.ts.
 */
import { ChannelCastMember } from '../../core/models/api.models';
import { FaceTrack } from './cartoon-track';

/** A character the renderer can draw: it has at least one mouth picture. */
export interface DrawableCharacter {
  readonly id: string;
  readonly name: string;
}

export interface CastPick {
  readonly trackId: number;
  /** Null: this person stays as they are in the background, with no character drawn on them. */
  readonly characterId: string | null;
}

/**
 * The cast to offer, in order: the channel's cast when it has one (main first), only characters
 * that can be drawn. When the channel has no cast yet, every drawable vault character, so the
 * page still works before a cast is chosen.
 */
export function castOrder(cast: readonly ChannelCastMember[], characters: readonly DrawableCharacter[]): string[] {
  const drawable = new Set(characters.map((c) => c.id));
  const ordered = [...cast].sort((a, b) => Number(b.isMain) - Number(a.isMain));
  const fromCast = ordered.map((m) => m.vaultCharacterId).filter((id) => drawable.has(id));
  return fromCast.length > 0 ? [...new Set(fromCast)] : characters.map((c) => c.id);
}

/** People by screen time, longest first, each with the next character in `order`; the rest get none. */
export function autoCast(tracks: readonly FaceTrack[], order: readonly string[]): CastPick[] {
  const byTime = [...tracks].sort((a, b) => b.screenTime - a.screenTime || a.firstT - b.firstT);
  const picks = new Map(byTime.map((t, i) => [t.id, order[i] ?? null]));
  return tracks.map((t) => ({ trackId: t.id, characterId: picks.get(t.id) ?? null }));
}

/**
 * Gives one person a different character (or none). Whoever had that character before swaps to
 * this person's old one, so the "everyone different" rule holds without a second click.
 */
export function recast(picks: readonly CastPick[], trackId: number, characterId: string | null): CastPick[] {
  const previous = picks.find((p) => p.trackId === trackId)?.characterId ?? null;
  return picks.map((p) => {
    if (p.trackId === trackId) return { ...p, characterId };
    if (characterId !== null && p.characterId === characterId) return { ...p, characterId: previous };
    return p;
  });
}
