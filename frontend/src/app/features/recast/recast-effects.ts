import { liveT, liveText } from '../../core/i18n/live.i18n';

/** Most effects one scene can show; the server refuses more. */
export const MAX_SCENE_EFFECTS = 4;

/** Plain words shown for each effect on the Recast page. */
export const EFFECT_LABELS: Record<string, string> = {
  rain: '🌧 Rain',
  lightning: '⚡ Lightning',
  dust: '🌫 Dust',
  smoke: '💨 Smoke',
  embers: '🔥 Embers',
  flood: '🌊 Flood',
  snow: '❄ Snow',
  fog: '☁ Fog',
};

export type EffectToggle = { ok: true; effects: string[] | null } | { ok: false; message: string };

/**
 * Turns one effect on or off for a scene. Null means "no effects", which is what the server sends for a calm
 * scene, so turning the last one off gives null rather than an empty list.
 */
export function toggleEffect(current: readonly string[] | null | undefined, effect: string): EffectToggle {
  const effects = [...(current ?? [])];
  const at = effects.indexOf(effect);
  if (at >= 0) {
    effects.splice(at, 1);
    return { ok: true, effects: effects.length ? effects : null };
  }
  if (effects.length >= MAX_SCENE_EFFECTS) {
    return { ok: false, message: liveT('studio.live.sceneCanHaveUpP0', { p0: MAX_SCENE_EFFECTS }) };
  }
  return { ok: true, effects: [...effects, effect] };
}

/** The label for an effect, falling back to the word itself for one this page doesn't know yet. */
export function effectLabel(effect: string): string {
  return liveText(EFFECT_LABELS[effect] ?? effect);
}
