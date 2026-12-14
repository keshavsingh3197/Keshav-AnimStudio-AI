/**
 * The script holds everything: what you change on the Live movie page (where everyone stands,
 * each line's times, emotion and action, the effect at a line's end, a scene's length, backdrop,
 * camera and music, who is on or off stage, the page's switches and each speaker's Gemini voice)
 * is written back into the script text, and read from it again by parseComedyScript.
 *
 *   [SETTINGS]: captions=on | popups=on | sounds=on | music=on | music_volume=35% | camera_moves=on | backdrop=auto
 *   [CAST]: Pappu | youth | orange hoodie | voice=man | gemini=Puck
 *   [SCENE]: street | night | camera=push | music=epic | length=14 | backdrop=studio
 *   [PLACE]: Pappu | x=0.3 | y=0.86 | depth=0.4 | size=1.2 | turn=30 | face=right | mood=angry | left_arm=0.4/-1.4 | from=1 | to=6
 *   [ON STAGE]: Chintu
 *   [OFF STAGE]: Mummy
 *   [Pappu]: (angry, jeep, target=Chintu, at=1.2-3.4) Line… [crash: DHISHOOM]
 *
 * Pure. Tested in script-writer.spec.ts.
 */
import { ScriptSettings, emotionWord, gestureWord, parseComedyScript } from './comedy-script';
import { SceneEdit, ScenePlace, normaliseName } from './story-movie';
import { isRecord } from '../../core/utils/guards';

/** What else the page knows, written into the script with the scene changes. */
export interface ScriptExtras {
  readonly settings?: ScriptSettings;
  /** Speaker name → Gemini voice. */
  readonly aiVoices?: Readonly<Record<string, string>>;
  /** Speaker name → the Vault character playing them, by its name (built-in cartoons are left out). */
  readonly vaultCast?: Readonly<Record<string, string>>;
}

const round = (v: number, places = 2) => String(Math.round(v * 10 ** places) / 10 ** places);
const onOff = (v: boolean) => (v ? 'on' : 'off');

/** The [SETTINGS] line for the page's switches, or null when there are none. */
export function settingsLine(s: ScriptSettings): string | null {
  const parts: string[] = [];
  if (s.captions != null) parts.push(`captions=${onOff(s.captions)}`);
  if (s.popups != null) parts.push(`popups=${onOff(s.popups)}`);
  if (s.sounds != null) parts.push(`sounds=${onOff(s.sounds)}`);
  if (s.music != null) parts.push(`music=${onOff(s.music)}`);
  if (s.musicVolume != null) parts.push(`music_volume=${Math.round(s.musicVolume * 100)}%`);
  if (s.cameraMoves != null) parts.push(`camera_moves=${onOff(s.cameraMoves)}`);
  if (s.actionBoost != null) parts.push(`action_boost=${onOff(s.actionBoost)}`);
  if (s.backdrop) parts.push(`backdrop=${s.backdrop}`);
  return parts.length ? `[SETTINGS]: ${parts.join(' | ')}` : null;
}

/** A [PLACE] line for where a character stands and how they hold themselves. */
export function placeLine(name: string, p: ScenePlace): string | null {
  const parts: string[] = [];
  if (p.x != null) parts.push(`x=${round(p.x, 3)}`);
  if (p.y != null) parts.push(`y=${round(p.y, 3)}`);
  if (p.depth != null) parts.push(`depth=${round(p.depth, 3)}`);
  if (p.size != null) parts.push(`size=${round(p.size, 3)}`);
  if (p.yaw != null) parts.push(`turn=${round(p.yaw, 1)}`);
  if (p.face) parts.push(`face=${p.face}`);
  if (p.mood) parts.push(`mood=${p.mood}`);
  if (p.arms?.left) parts.push(`left_arm=${round(p.arms.left.up, 3)}/${round(p.arms.left.bend, 3)}`);
  if (p.arms?.right) parts.push(`right_arm=${round(p.arms.right.up, 3)}/${round(p.arms.right.bend, 3)}`);
  if (p.from != null) parts.push(`from=${round(p.from)}`);
  if (p.to != null) parts.push(`to=${round(p.to)}`);
  return parts.length ? `[PLACE]: ${name} | ${parts.join(' | ')}` : null;
}

/** Splits a said line into what comes before its words ("[Name]: "), its (brackets) and the words. */
function splitLine(line: string): { lead: string; paren: string[] | null; words: string } {
  const directive = /^(\s*\[[^\]]+\]\s*:\s*)(.*)$/.exec(line);
  const plain = directive ? null : /^(\s*[^:[\]()]{1,40}:\s*)(.+)$/.exec(line);
  const lead = directive?.[1] ?? plain?.[1] ?? '';
  const rest = directive?.[2] ?? plain?.[2] ?? line;
  const paren = /^\s*\(([^)]*)\)\s*/.exec(rest);
  return {
    lead,
    paren: paren ? paren[1].split(/[,;]/).map((x) => x.trim()).filter(Boolean) : null,
    words: paren ? rest.slice(paren[0].length) : rest.trimStart(),
  };
}

/** A gesture as written in brackets: its own word when it has one, else do=id. */
function gestureText(id: string): string {
  return gestureWord(id) === id ? id : `do=${id}`;
}

/** One said line with your emotion, action, partner, times and line-end effect written in. */
export function rewriteLine(line: string, edit: SceneEdit, index: number): string {
  const act = edit.lineActs?.[index];
  const time = edit.times?.[index];
  const fx = edit.lineFx?.[index];
  if (!act && !time && !fx) return line;
  const { lead, paren, words } = splitLine(line);
  let items = paren ?? [];
  const isTarget = (x: string) => /^target\s*=/i.test(x);
  const isAt = (x: string) => /^at\s*=/i.test(x);
  const isDo = (x: string) => /^do\s*=/i.test(x);
  if (act?.emotion) items = items.filter((x) => !emotionWord(x));
  // A new emotion with no action of its own acts with that emotion's hands, as the page does.
  if (act?.gesture || act?.emotion) items = items.filter((x) => !gestureWord(x) && !isDo(x));
  if (act?.target) items = items.filter((x) => !isTarget(x));
  if (time) items = items.filter((x) => !isAt(x));
  const add: string[] = [];
  if (act?.emotion) add.push(act.emotion);
  if (act?.gesture) add.push(gestureText(act.gesture));
  if (act?.target) add.push(`target=${act.target}`);
  items = [...add, ...items];
  if (time) items.push(`at=${round(time.start)}-${round(time.end)}`);
  let text = words.trimEnd();
  if (fx) {
    const word = edit.lineWords?.[index];
    const tag = word ? `[${fx}: ${word}]` : `[${fx}]`;
    if (!text.endsWith(tag)) text = `${text} ${tag}`;
  }
  return `${lead}${items.length ? `(${items.join(', ')}) ` : ''}${text}`;
}

/** A [SCENE] line with your length, backdrop, camera and music written in place of its own. */
export function rewriteSceneLine(line: string, edit: SceneEdit): string {
  const m = /^(\s*\[[^\]]+\]\s*:\s*)(.*)$/.exec(line);
  if (!m) return line;
  const drop = (re: RegExp) => (p: string) => !re.test(p);
  let parts = m[2].split('|').map((p) => p.trim()).filter(Boolean);
  parts = parts.filter(drop(/^(length|seconds|duration|backdrop)\s*[:=]/i));
  if (edit.camera) parts = parts.filter(drop(/^camera\s*[:=]/i));
  if (edit.music) parts = parts.filter(drop(/^music\s*[:=]/i));
  if (edit.camera) parts.push(`camera=${edit.camera}`);
  if (edit.music) parts.push(`music=${edit.music}`);
  if (edit.seconds) parts.push(`length=${round(edit.seconds, 1)}`);
  if (edit.backdrop) parts.push(`backdrop=${edit.backdrop}`);
  return `${m[1]}${parts.join(' | ')}`;
}

/** A [CAST] line with the speaker's Gemini voice and Vault character written in. */
function rewriteCastLine(line: string, gemini: string | undefined, vault: string | undefined): string {
  const m = /^(\s*\[[^\]]+\]\s*:\s*)(.*)$/.exec(line);
  if (!m) return line;
  let parts = m[2].split('|').map((p) => p.trim());
  if (gemini !== undefined) parts = parts.filter((p, i) => i === 0 || !/^gemini\s*[:=]/i.test(p));
  if (vault !== undefined) parts = parts.filter((p, i) => i === 0 || !/^vault\s*[:=]/i.test(p));
  if (gemini) parts.push(`gemini=${gemini}`);
  if (vault) parts.push(`vault=${vault}`);
  return `${m[1]}${parts.join(' | ')}`;
}

/**
 * The script with every change written in: `edits` are the page's changes by scene number (the
 * whole of them, so a scene's [PLACE] lines are written again from them). Reading the result gives
 * the same movie; recorded voices and uploaded pictures stay in this browser.
 */
export function scriptWithEdits(source: string, edits: Readonly<Record<number, SceneEdit>>, extras: ScriptExtras = {}): string {
  const script = parseComedyScript(source);
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const replace = new Map<number, string>();
  const before = new Map<number, string[]>();
  const after = new Map<number, string[]>();
  const skip = new Set<number>();
  const insertBefore = (at: number, text: string[]) => before.set(at, [...(before.get(at) ?? []), ...text]);
  const nameOf = (key: string) => script.cast.find((c) => normaliseName(c.name) === key)?.name ?? key;

  if (extras.settings) {
    const line = settingsLine(extras.settings);
    const [first, ...rest] = script.map.settingsLines;
    for (const n of rest) skip.add(n);
    if (first === undefined) {
      if (line) insertBefore(script.map.header, [line]);
    } else if (line) {
      if (line !== lines[first]) replace.set(first, line);
    } else {
      skip.add(first);
    }
  }
  for (const c of script.cast) {
    const at = script.map.castLines[normaliseName(c.name)];
    if (at === undefined) continue;
    const gemini = extras.aiVoices ? extras.aiVoices[c.name] ?? '' : undefined;
    const vault = extras.vaultCast ? extras.vaultCast[c.name] ?? '' : undefined;
    const next = rewriteCastLine(lines[at], gemini, vault);
    if (next !== lines[at]) replace.set(at, next);
  }
  for (const scene of script.map.scenes) {
    const edit = edits[scene.number] ?? {};
    for (const n of scene.extraLines) skip.add(n);
    const extra: string[] = [];
    for (const [key, place] of Object.entries(edit.places ?? {})) {
      const line = placeLine(nameOf(key), place);
      if (line) extra.push(line);
    }
    if (edit.added?.length) extra.push(`[ON STAGE]: ${edit.added.join(', ')}`);
    if (edit.removed?.length) extra.push(`[OFF STAGE]: ${edit.removed.map(nameOf).join(', ')}`);
    if (scene.sceneLine !== null) {
      const next = rewriteSceneLine(lines[scene.sceneLine], edit);
      if (next !== lines[scene.sceneLine]) replace.set(scene.sceneLine, next);
      if (extra.length) after.set(scene.sceneLine, extra);
    } else {
      const head = rewriteSceneLine(`[SCENE]: ${scene.headline}`, edit);
      if (head !== `[SCENE]: ${scene.headline}` || extra.length) insertBefore(scene.firstLine, [head, ...extra]);
    }
    scene.lineSources.forEach((n, i) => {
      const next = rewriteLine(replace.get(n) ?? lines[n], edit, i);
      if (next !== lines[n]) replace.set(n, next);
    });
  }

  const out: string[] = [];
  lines.forEach((line, n) => {
    out.push(...(before.get(n) ?? []));
    if (!skip.has(n)) out.push(replace.get(n) ?? line);
    out.push(...(after.get(n) ?? []));
  });
  out.push(...(before.get(lines.length) ?? []));
  return out.join('\n');
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Your page changes with the script's changes laid over them: only what the script changed since
 * it was last read (`was`) is taken from it (`now`), so a page change the script never mentioned
 * is kept, and whatever you wrote in the script wins.
 */
export function mergeScriptEdits(
  page: Readonly<Record<number, SceneEdit>>, was: Readonly<Record<number, SceneEdit>> | null, now: Readonly<Record<number, SceneEdit>>,
): Record<number, SceneEdit> {
  const out: Record<number, Record<string, unknown>> = {};
  for (const [n, e] of Object.entries(page)) out[Number(n)] = { ...e };
  const scenes = new Set([...Object.keys(was ?? {}), ...Object.keys(now)].map(Number));
  for (const n of scenes) {
    const before = (was?.[n] ?? {}) as Record<string, unknown>;
    const after = (now[n] ?? {}) as Record<string, unknown>;
    const edit = (out[n] ??= {});
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (was && same(before[key], after[key])) continue;
      const a = after[key];
      const b = before[key];
      if (isRecord(a) || isRecord(b)) {
        // Records (places, times) change entry by entry.
        const merged: Record<string, unknown> = { ...(isRecord(edit[key]) ? edit[key] as Record<string, unknown> : {}) };
        const keys = new Set([...Object.keys(isRecord(b) ? b : {}), ...Object.keys(isRecord(a) ? a : {})]);
        for (const k of keys) {
          const av = isRecord(a) ? a[k] : undefined;
          if (was && same(isRecord(b) ? b[k] : undefined, av)) continue;
          if (av === undefined) delete merged[k];
          else merged[k] = av;
        }
        if (Object.keys(merged).length) edit[key] = merged;
        else delete edit[key];
      } else if (a === undefined) {
        delete edit[key];
      } else {
        edit[key] = a;
      }
    }
    if (!Object.keys(edit).length) delete out[n];
  }
  return out as Record<number, SceneEdit>;
}

/** The page's switches with the ones the script changed since it was last read laid over them. */
export function mergeScriptSettings(was: ScriptSettings | null, now: ScriptSettings): ScriptSettings {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(now)) {
    if (!was || !same((was as Record<string, unknown>)[k], v)) out[k] = v;
  }
  return out as ScriptSettings;
}
