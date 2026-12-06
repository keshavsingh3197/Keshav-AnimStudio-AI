import { ChannelCastMember } from '../../core/models/api.models';

/** Same ceiling the server keeps: a cartoon channel's regulars are a handful, not dozens. */
export const MAX_CHANNEL_CAST = 12;

/**
 * The cast as the server stores it: no blanks or repeats, at most {@link MAX_CHANNEL_CAST}, and exactly one main
 * character whenever there is anyone (the first marked main, else the first in the list).
 */
export function normalizeCast(members: readonly ChannelCastMember[]): ChannelCastMember[] {
  const seen = new Set<string>();
  const cast: ChannelCastMember[] = [];
  for (const m of members) {
    const id = m.vaultCharacterId?.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    cast.push({ vaultCharacterId: id, isMain: !!m.isMain });
    if (cast.length === MAX_CHANNEL_CAST) break;
  }
  const main = Math.max(0, cast.findIndex((m) => m.isMain));
  return cast.map((m, i) => ({ ...m, isMain: i === main }));
}

/** Adds a character to the cast, or takes them out when they are already in it. */
export function toggleCastMember(cast: readonly ChannelCastMember[], characterId: string): ChannelCastMember[] {
  return cast.some((m) => m.vaultCharacterId === characterId)
    ? normalizeCast(cast.filter((m) => m.vaultCharacterId !== characterId))
    : normalizeCast([...cast, { vaultCharacterId: characterId, isMain: false }]);
}

/** Makes one character the main character, adding them to the cast first if needed. */
export function setCastMain(cast: readonly ChannelCastMember[], characterId: string): ChannelCastMember[] {
  const withMember = cast.some((m) => m.vaultCharacterId === characterId)
    ? cast
    : [...cast, { vaultCharacterId: characterId, isMain: false }];
  return normalizeCast(withMember.map((m) => ({ ...m, isMain: m.vaultCharacterId === characterId })));
}

/** The characters in a channel's cast, main character first, then in cast order. Unknown ids are skipped. */
export function castCharacters<T extends { id: string }>(characters: readonly T[], cast: readonly ChannelCastMember[]): T[] {
  const byId = new Map(characters.map((c) => [c.id, c]));
  return normalizeCast(cast)
    .sort((a, b) => Number(b.isMain) - Number(a.isMain))
    .map((m) => byId.get(m.vaultCharacterId))
    .filter((c): c is T => !!c);
}

/** True when two casts would save the same: same characters, same order, same main. */
export function sameCast(a: readonly ChannelCastMember[], b: readonly ChannelCastMember[]): boolean {
  const x = normalizeCast(a);
  const y = normalizeCast(b);
  return x.length === y.length && x.every((m, i) => m.vaultCharacterId === y[i].vaultCharacterId && m.isMain === y[i].isMain);
}
