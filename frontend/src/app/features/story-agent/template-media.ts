/**
 * The downloaded template holds everything, recordings and pictures included: your own voice takes
 * and uploaded backdrops are written at its end as [MEDIA] lines (base64), so opening the file again
 * (on this browser or another) brings back the script and every one of them.
 *
 *   [MEDIA]: take | s1-l0 | audio/webm | GkXfo59ChoEBQveBAULygQRC…
 *   [MEDIA]: backdrop | 2 | image/png | iVBORw0KGgoAAAANSUhEUgAA…
 *   [MEDIA]: character | Raju | image/png | iVBORw0KGgo…      (an imported 2D picture of a cast member)
 *   [MEDIA]: model | Raju | model/gltf-binary | Z2xURgIAAAA…   (their imported 3D model)
 */
export const SCRIPT_MARKER = '==================== YOUR SCRIPT WITH ALL CHANGES ====================';
export const MEDIA_MARKER = '==================== YOUR RECORDINGS AND PICTURES ====================';
const SCRIPT_NOTE = '(Paste this back into AnimStudio';
const MEDIA_NOTE = '(Your own voice takes';

/** A recorded line, a scene's background, a character's 2D picture, or a character's 3D model (.glb). */
export type MediaKind = 'take' | 'backdrop' | 'character' | 'model';

export interface TemplateMedia {
  readonly kind: MediaKind;
  /** A take's line id (s1-l0) or a backdrop's scene number. */
  readonly key: string;
  readonly type: string;
  readonly base64: string;
}

export interface ReadTemplate {
  readonly script: string;
  readonly media: TemplateMedia[];
  /** Whether it was a downloaded template (rules and all), not just a script. */
  readonly template: boolean;
}

const MEDIA_LINE = /^\[MEDIA\]\s*:\s*(take|backdrop|character|model)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([A-Za-z0-9+/=]+)\s*$/i;

function validKey(kind: MediaKind, key: string): boolean {
  if (kind === 'take') return /^s\d+-l\d+$/.test(key);
  if (kind === 'backdrop') return /^\d+$/.test(key);
  // A cast member's name: letters, marks, digits and spaces, as the script's own names are compared.
  return key.length <= 80 && /^[\p{L}\p{M}\p{N} ]+$/u.test(key);
}

function validType(kind: MediaKind, type: string): boolean {
  const wanted = kind === 'take' ? /^audio\//i : kind === 'model' ? /^model\/gltf-binary$/i : /^image\//i;
  return wanted.test(type) && !/\s/.test(type);
}

/** One recording or picture as a template line. */
export function mediaLine(m: TemplateMedia): string {
  return `[MEDIA]: ${m.kind} | ${m.key} | ${m.type} | ${m.base64}`;
}

/** The template's last section: every recording and picture, or nothing when there are none. */
export function mediaSection(media: readonly TemplateMedia[]): string {
  const usable = media.filter((m) => validKey(m.kind, m.key) && validType(m.kind, m.type) && m.base64);
  if (!usable.length) return '';
  const takes = usable.filter((m) => m.kind === 'take').length;
  return `\n${MEDIA_MARKER}\n` +
    `${MEDIA_NOTE} (${takes}) and uploaded pictures and models (${usable.length - takes}), so this file holds everything. ` +
    `Open this file with "Open a template file" on the Live movie page and they come back. Other tools can skip these lines.)\n` +
    `${usable.map(mediaLine).join('\n')}\n`;
}

/** Splits a downloaded template (or a plain script) into the script and its recordings and pictures. */
export function readTemplate(text: string): ReadTemplate {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const media: TemplateMedia[] = [];
  const kept: string[] = [];
  const scriptAt = lines.findIndex((l) => l.trim() === SCRIPT_MARKER);
  let inScript = scriptAt < 0;
  lines.forEach((line, i) => {
    const m = MEDIA_LINE.exec(line.trim());
    if (m) {
      const kind = m[1].toLowerCase() as MediaKind;
      if (validKey(kind, m[2]) && validType(kind, m[3])) media.push({ kind, key: m[2], type: m[3], base64: m[4] });
      return;
    }
    const t = line.trim();
    if (t === MEDIA_MARKER) inScript = false;
    else if (i === scriptAt) inScript = true;
    else if (inScript && !(t.startsWith(SCRIPT_NOTE) && i === scriptAt + 1) && !t.startsWith(MEDIA_NOTE)) kept.push(line);
  });
  return { script: kept.join('\n').trim(), media, template: scriptAt >= 0 };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
