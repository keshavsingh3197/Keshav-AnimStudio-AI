/**
 * Artwork made outside the app (an image tool, an image-to-3D tool) and brought in as one pack: a picture per
 * character for the 2D movie, a .glb model per character for the 3D movie, and a painted background per place.
 *
 *   artworkBrief   what to ask the outside tool for, one prompt and one file name per character and place
 *   matchArtwork   which character or scene each picked file is for, from its name
 *   check…         whether a picture will animate cleanly, before it reaches a movie
 *
 * The pictures themselves go through the cut-out and puppet code every Vault character uses (cartoon-cutout,
 * cartoon-parts, cartoon-puppet); nothing here draws. Pure: no DOM. Tested in artwork-pack.spec.ts.
 */
import { hasWhiteBackdrop } from '../video-cartoon/cartoon-cutout';
import { normaliseName } from './story-movie';

export type ArtworkKind = 'character' | 'model' | 'backdrop';

export interface ArtworkMatch {
  readonly file: string;
  readonly kind: ArtworkKind;
  /** The cast member a character picture or model is for. */
  readonly name?: string;
  /** The scene a background is for. */
  readonly scene?: number;
}

export interface ArtworkCast { readonly name: string; readonly role?: string; readonly look?: string }
export interface ArtworkScene { readonly number: number; readonly headline: string; readonly mood?: string | null }

/** The most files one pack may hold, and the biggest a picture or a model may be. */
export const ARTWORK_MAX_FILES = 80;
export const ARTWORK_MAX_PICTURE_BYTES = 15 * 1024 * 1024;
export const ARTWORK_MAX_MODEL_BYTES = 25 * 1024 * 1024;

const PICTURE = /\.(png|jpe?g|webp)$/i;
const MODEL = /\.glb$/i;

/** A file name with nothing in it but letters, digits, spaces and . _ - (what every tool and disk keeps). */
export function safeFileName(name: string): string {
  return name.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() || 'untitled';
}

/** Every different place in the script, in order, with the scenes set there. */
export function artworkPlaces(scenes: readonly ArtworkScene[]): { place: string; scenes: number[]; mood: string }[] {
  const out: { place: string; scenes: number[]; mood: string }[] = [];
  for (const s of scenes) {
    const key = normaliseName(s.headline);
    const hit = out.find((p) => normaliseName(p.place) === key);
    if (hit) hit.scenes.push(s.number);
    else out.push({ place: s.headline.trim(), scenes: [s.number], mood: (s.mood ?? '').trim() });
  }
  return out;
}

/**
 * What a picked file is for, from its name:
 *   character - Name.png / char 2.png   a cast member's 2D picture (by name, or by their number in the cast)
 *   character - Name.glb                their 3D model
 *   place - checkpost.png               the background of every scene set there
 *   scene 3.png / bg 3.png              the background of that one scene (wins over its place)
 * A bare cast name (Raju.png) or place name (checkpost.png) is understood too.
 */
export function matchArtwork(
  files: readonly string[], cast: readonly ArtworkCast[], scenes: readonly ArtworkScene[],
): { matched: ArtworkMatch[]; unmatched: string[] } {
  const matched: ArtworkMatch[] = [];
  const unmatched: string[] = [];
  const places = artworkPlaces(scenes);
  const castNamed = (words: string) => {
    const key = normaliseName(words);
    if (!key) return null;
    const index = /^\d+$/.test(key) ? Number(key) - 1 : -1;
    return cast[index] ?? cast.find((c) => normaliseName(c.name) === key) ?? null;
  };
  const placeNamed = (words: string) => places.find((p) => normaliseName(p.place) === normaliseName(words)) ?? null;
  for (const file of files.slice(0, ARTWORK_MAX_FILES)) {
    const leaf = file.split(/[\\/]/).pop() ?? file;
    const model = MODEL.test(leaf);
    if (!model && !PICTURE.test(leaf)) { unmatched.push(file); continue; }
    const base = leaf.replace(/\.[^.]+$/, '').replace(/[_\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    const character = /^(?:character|char|cast|किरदार)\s*(.+)$/iu.exec(base);
    const one = /^(?:scene|bg|background|backdrop|सीन)\s*(\d+)\b/iu.exec(base);
    const place = /^(?:place|location|set|जगह)\s+(.+)$/iu.exec(base);
    const who = character ? castNamed(character[1]) : castNamed(base);
    if (who) { matched.push({ file, kind: model ? 'model' : 'character', name: who.name }); continue; }
    if (model) { unmatched.push(file); continue; }
    if (one && scenes.some((s) => s.number === Number(one[1]))) { matched.push({ file, kind: 'backdrop', scene: Number(one[1]) }); continue; }
    const where = place ? placeNamed(place[1]) : placeNamed(base);
    if (where) { for (const scene of where.scenes) matched.push({ file, kind: 'backdrop', scene }); continue; }
    unmatched.push(file);
  }
  // A picture for one scene wins over the picture for its place.
  const own = new Set(matched.filter((m) => m.kind === 'backdrop' && /^(?:scene|bg|background|backdrop|सीन)/iu.test((m.file.split(/[\\/]/).pop() ?? '').trim())).map((m) => m.scene));
  return {
    matched: matched.filter((m) => m.kind !== 'backdrop' || !own.has(m.scene) || /^(?:scene|bg|background|backdrop|सीन)/iu.test((m.file.split(/[\\/]/).pop() ?? '').trim())),
    unmatched,
  };
}

/** A cast role in plain words for an image tool (the parser's own role names are not ones a person would write). */
function roleWords(role: string | undefined): string {
  return role === 'scholar' ? 'young adult' : role === 'king' ? 'boss' : role ?? '';
}

/** The sheet to give an image tool (and, for 3D, an image-to-3D tool): one prompt and one file name per character and place. */
export function artworkBrief(title: string, cast: readonly ArtworkCast[], scenes: readonly ArtworkScene[], style: '2d' | '3d', wide = true): string {
  const frame = wide ? '16:9, 1920 x 1080' : '9:16, 1080 x 1920';
  const lines: string[] = [
    `ARTWORK PACK FOR: ${title || 'Untitled'}`,
    '',
    'Make each picture below in your image tool, save it under the file name given, then use',
    '"Import artwork pack" on the Live movie page and pick all the files at once.',
    'Keep one drawing style for every character and every background (paste the same style words each time).',
    'Use your own original characters: no real people, and no characters copied from films, shows or other channels.',
    '',
    '== CHARACTERS (2D) ==',
    'Rules, so the app can cut the picture into moving parts (head, body, arms, legs):',
    '  - one character only, whole body from the top of the hair to the soles of the feet, nothing cut off',
    '  - facing the camera, standing straight, arms held a little away from the body, legs slightly apart',
    '  - hands and feet visible; nothing held across the body; mouth closed, calm face',
    '  - flat colours with clean dark outlines; plain pure white background; no shadow, no floor, no text',
    '  - tall picture (3:4), at least 1024 px high',
    '',
  ];
  cast.forEach((c, i) => {
    lines.push(
      `${i + 1}. ${c.name}`,
      `   File: character - ${safeFileName(c.name)}.png   (or: character ${i + 1}.png)`,
      `   Prompt: Full-body 2D cartoon character, front view, standing straight in an A-pose with arms slightly away from the body, ` +
        `${[roleWords(c.role), c.look].filter(Boolean).join(', ') || 'friendly adult'}, flat colours, clean dark outlines, mouth closed, ` +
        'plain pure white background, no shadow, no text, whole body visible head to feet.',
      '',
    );
  });
  if (style === '3d') {
    lines.push(
      '== CHARACTERS (3D) ==',
      'For the 3D movie each character can also have a model. Give the 2D picture above to an image-to-3D tool and export:',
      '  - one .glb file per character (binary glTF, textures inside the file), under 25 MB',
      '  - standing upright, feet on the ground, facing forward',
      '  A model replaces the built-in 3D body. It moves across the stage, turns, jumps and rides as a whole;',
      '  its own arms and legs do not bend. A character without a model keeps the built-in 3D body.',
      '',
    );
    cast.forEach((c, i) => lines.push(`${i + 1}. ${c.name}   File: character - ${safeFileName(c.name)}.glb   (or: character ${i + 1}.glb)`));
    lines.push('');
  }
  lines.push(
    `== BACKGROUNDS${style === '3d' ? ' (used by the 2D movie; the 3D movie builds its own sets)' : ''} ==`,
    `Rules: ${frame}; no people, no animals in front, no text or logos; the lower third open, level ground for the characters to stand on.`,
    '',
  );
  artworkPlaces(scenes).forEach((p) => {
    lines.push(
      `- ${p.place}   (scene${p.scenes.length === 1 ? '' : 's'} ${p.scenes.join(', ')})`,
      `   File: place - ${safeFileName(p.place)}.png   (one scene only: scene ${p.scenes[0]}.png)`,
      `   Prompt: 2D cartoon background painting, ${p.place}${p.mood ? `, ${p.mood}` : ''}, wide establishing view, ` +
        `empty of people, open level ground across the lower third, flat colours with clean outlines, ${frame}, no text.`,
      '',
    );
  });
  return lines.join('\n');
}

export interface PictureCheck {
  /** False when the picture should not be used as it is. */
  readonly ok: boolean;
  /** What stops it being used. */
  readonly problems: string[];
  /** What will work but could look better. */
  readonly notes: string[];
}

/**
 * Whether a character picture will cut into a clean puppet: big enough, on plain white or see-through, one whole
 * standing figure with nothing cut off at the top or bottom.
 */
export function checkCharacterPicture(rgba: Uint8ClampedArray, w: number, h: number): PictureCheck {
  const problems: string[] = [];
  const notes: string[] = [];
  if (w < 1 || h < 1 || rgba.length < w * h * 4) return { ok: false, problems: ['The picture could not be read.'], notes };
  if (h < 400) problems.push(`It is only ${h} px high; a character needs at least 400 (1024 is best).`);
  else if (h < 800) notes.push(`It is ${h} px high; 1024 or more keeps the face sharp in close-ups.`);
  // See-through already, or on white the cut-out can remove.
  let clear = 0;
  let border = 0;
  const edge = (x: number, y: number) => { border++; if (rgba[(y * w + x) * 4 + 3] < 24) clear++; };
  for (let x = 0; x < w; x++) { edge(x, 0); edge(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { edge(0, y); edge(w - 1, y); }
  const transparent = clear / Math.max(1, border) > 0.9;
  const white = !transparent && hasWhiteBackdrop(rgba, w, h);
  if (!transparent && !white) {
    problems.push('Its background is not plain white or see-through, so the character cannot be cut out of it.');
    return { ok: false, problems, notes };
  }
  // The figure's box: everything that is not background.
  const step = Math.max(1, Math.floor(Math.min(w, h) / 400));
  let left = w; let right = -1; let top = h; let bottom = -1;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      const solid = transparent ? rgba[i + 3] > 48 : rgba[i + 3] > 48 && !(rgba[i] > 236 && rgba[i + 1] > 236 && rgba[i + 2] > 236);
      if (!solid) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return { ok: false, problems: ['Nothing is drawn in it.'], notes };
  const bw = right - left + step;
  const bh = bottom - top + step;
  if (top <= step || bottom >= h - 1 - step) problems.push('The character touches the top or bottom edge, so the head or the feet are cut off. Leave a margin all round.');
  if (bw > bh * 1.15) problems.push('It is wider than it is tall: it should be one character standing upright, not lying down or a group.');
  else if (bw > bh * 0.85) notes.push('The arms are spread very wide; an A-pose (arms a little away from the body) cuts more cleanly.');
  if (bh < h * 0.5) notes.push('The character fills less than half the picture; crop closer so more of the picture is the character.');
  return { ok: problems.length === 0, problems, notes };
}

/** Whether a background picture suits the movie's frame: big enough, and close enough to its shape not to lose much when cropped. */
export function checkBackdropPicture(w: number, h: number, wide = true): PictureCheck {
  const problems: string[] = [];
  const notes: string[] = [];
  const need = wide ? { w: 960, h: 540 } : { w: 540, h: 960 };
  if (w < need.w || h < need.h) problems.push(`It is ${w} x ${h}; a background needs at least ${need.w} x ${need.h}.`);
  const want = wide ? 16 / 9 : 9 / 16;
  const off = Math.abs(w / Math.max(1, h) - want) / want;
  if (off > 0.25) notes.push(`Its shape is far from ${wide ? '16:9' : '9:16'}, so its sides${wide ? '' : ' or top'} will be cropped.`);
  return { ok: problems.length === 0, problems, notes };
}

/** The first bytes of a binary glTF file: "glTF", version 2. */
export function looksLikeGlb(head: Uint8Array): boolean {
  return head.length >= 12 && head[0] === 0x67 && head[1] === 0x6c && head[2] === 0x54 && head[3] === 0x46 && head[4] === 2 && head[5] === 0 && head[6] === 0 && head[7] === 0;
}
