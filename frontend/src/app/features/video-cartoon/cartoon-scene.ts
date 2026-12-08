/**
 * Video → Cartoon scene step: after the analysis, one frame (people blanked out in grey) goes to the
 * server, which says which vault background setting it shows (a living room, a classroom, a street).
 * The best matching background in the Creative Vault is then used; when there is none, the page
 * offers to create one.
 */
export interface SceneSuggestion {
  readonly available: boolean;
  /** One of the vault's background setting keys, e.g. "LivingRoom", or null when unsure. */
  readonly setting: string | null;
  readonly settingLabel: string | null;
  readonly timeOfDay: string | null;
  /** A short description of the place, for a new background's prompt. */
  readonly place: string | null;
}

export interface BackgroundLike {
  readonly assetId: string;
  readonly name: string;
  readonly settingTag: string | null;
  readonly width: number | null;
  readonly height: number | null;
}

/**
 * The background that best fits the setting: tagged with it, or with it in the name ("[LivingRoom]",
 * "Living Room"). Among those, one named for the channel's main character ("Golu Home ...") and one
 * in portrait (a Shorts frame) are preferred. Null when nothing fits the setting.
 */
export function pickBackground<T extends BackgroundLike>(backgrounds: readonly T[], setting: string | null, mainName: string | null): T | null {
  const best = rankBackgrounds(backgrounds, setting, mainName)[0];
  return best?.match ? best.background : null;
}

/**
 * Every background, best first for the scene: the ones that fit the setting (marked `match`),
 * then the channel's own (named for the main character), then portrait ones, then the rest.
 */
export function rankBackgrounds<T extends BackgroundLike>(
  backgrounds: readonly T[], setting: string | null, mainName: string | null,
): { background: T; match: boolean }[] {
  const key = setting ? normalise(setting) : '';
  const main = mainName ? normalise(mainName) : '';
  return backgrounds
    .map((bg, i) => {
      const tagged = !!key && !!bg.settingTag && normalise(bg.settingTag) === key;
      const named = !!key && normalise(bg.name).includes(key);
      let score = tagged ? 3 : named ? 2 : 0;
      if (main && normalise(bg.name).includes(main)) score += 1;
      if (bg.width && bg.height && bg.height > bg.width) score += 0.5;
      return { background: bg, match: tagged || named, score, i };
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ background, match }) => ({ background, match }));
}

/** Lower case, letters and digits only, so "Living Room", "living-room" and "LivingRoom" match. */
function normalise(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

/** The prompt for a new background of this scene: flat 2D cartoon, empty, with room for the cast. */
export function backgroundPrompt(scene: SceneSuggestion): string {
  const place = scene.place ?? scene.settingLabel ?? 'an everyday Indian home';
  return [
    `Flat 2D cartoon background of ${place}`,
    scene.settingLabel ? `(${scene.settingLabel})` : '',
    scene.timeOfDay ? `, ${scene.timeOfDay.toLowerCase()} light` : '',
    '. Bright cheerful colours, clean bold outlines, simple shapes, Indian kids cartoon style, vertical 9:16.',
    ' No people, no characters, no animals, no text, no logos.',
    ' Keep open floor space in the lower middle for characters to stand, and the top fifth simple and uncluttered.',
  ].join('').replace(/\s+\./g, '.').replace(/\s+,/g, ',').trim();
}

/** A name for the new background, e.g. "Golu Living Room [LivingRoom]". */
export function backgroundName(scene: SceneSuggestion, mainName: string | null): string {
  const label = scene.settingLabel ?? scene.setting ?? 'Scene';
  const short = label.length > 40 ? label.slice(0, 40).trim() : label;
  return `${mainName ? `${mainName} ` : ''}${short}${scene.setting ? ` [${scene.setting}]` : ''}`.trim();
}

