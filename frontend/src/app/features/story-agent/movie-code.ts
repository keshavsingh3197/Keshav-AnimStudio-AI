/**
 * Movie code: the script as a second-by-second plan that goes out to any AI tool and comes back.
 *
 *  - buildBrief: your settings (idea, language, 2D or 3D, length, scenes, how often something must
 *    happen, who is in it) and the second-by-second rules, with the whole script format under them,
 *    as one text to paste into ChatGPT, Gemini, Claude… (or, for a script that needs work, with
 *    what the checker found).
 *  - analyseScript: reads a script the way the movie does and says where seconds are empty, two
 *    lines land on top of each other, times run past the end, a scene has times but no length=, a
 *    line is too short to say its words, or a [tag] is one we don't have. Each says where.
 *  - repairScript: the fixes that need no guessing, written back into the script line by line
 *    (script-writer.ts does the writing); everything else is left, with the reason.
 *  - beatSheet / characterTracks: every second of the movie (and every character's part) read from
 *    the script, to copy as text or CSV.
 *
 * Pure. Tested in movie-code.spec.ts.
 */
import type { StoryScene } from '../../core/models/story-agent.models';
import { csvCell } from '../../core/utils/csv';
import { COMEDY_FX, fxFromTag, parseFx } from '../video-cartoon/comedy-fx';
import { TRAILER_LOOKS, lookFromTag } from '../video-cartoon/trailer-fx';
import type { ComedyScript, MovieStyle, ScriptSceneSource } from './comedy-script';
import { lineSeconds, parseComedyScript, scriptGuide } from './comedy-script';
import { actionBeats, directMovie, directScene } from './action-director';
import { TimelineSecond, secondBySecond } from './movie-timeline';
import { rewriteLine, rewriteSceneLine } from './script-writer';
import { MovieScene, NARRATOR, SceneEdit, planMovie } from './story-movie';
import { readTemplate } from './template-media';

// ───────────────────────────── small helpers ─────────────────────────────

const r1 = (n: number) => Math.round(n * 10) / 10;
const ceil1 = (n: number) => Math.ceil(n * 10 - 1e-6) / 10;
const sec = (n: number) => String(r1(n));
/** Seconds as m:ss. */
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const who = (name: string) => (name === NARRATOR ? 'Narrator' : name);
const eolOf = (text: string) => (text.includes('\r\n') ? '\r\n' : '\n');
const linesOf = (text: string) => text.replace(/\r\n/g, '\n').split('\n');
const list = (nums: readonly number[], max = 6) =>
  nums.length <= max ? nums.join(', ') : `${nums.slice(0, max).join(', ')} and ${nums.length - max} more`;

/** The script itself when a whole downloaded template (rules, script, recordings) was given. */
function scriptOf(source: string): string {
  const t = readTemplate(source);
  return t.template ? t.script : source;
}

/** The movie as the page plans it from a read script (no voices recorded, every character drawn). */
function planOf(script: ComedyScript): MovieScene[] {
  return planMovie(script.scenes, () => true, (s) => s.estimatedSeconds, undefined, false, (s) => script.edits[s.number]);
}

/** The same movie with the Action boost applied (long actions cut into beats), as the page plays it, unless that is off. */
function directedPlan(script: ComedyScript, actionBoost: boolean | undefined): MovieScene[] {
  const plan = planOf(script);
  return actionBoost === false ? plan : directMovie(plan);
}

/** The actions the movie cuts a held stretch of a scene into by itself (Action boost), when it covers nearly all of it. */
function autoBeats(scene: MovieScene, from: number, to: number): string[] | null {
  const inside = actionBeats(scene).filter((b) => b.start >= from - 0.05 && b.end <= to + 0.05);
  const covered = inside.reduce((n, b) => n + (b.end - b.start), 0);
  return inside.length && covered >= (to - from) * 0.85 ? inside.map((b) => b.gesture) : null;
}

/** Spoken words a line needs a rough time for, and whether it is a silent beat (only tags and ♪). */
function bodyOf(text: string): { text: string; silent: boolean; words: number } {
  const body = parseFx(text).text;
  const silent = body === '' || body === '♪';
  return { text: body, silent, words: silent ? 0 : body.split(/\s+/).filter(Boolean).length };
}

/** About how long it takes to say that many words at a lively pace. */
const speechSeconds = (words: number) => words * 0.33 + 0.3;

// ───────────────────────────── the brief ─────────────────────────────

/** How often something new has to happen on screen. */
export type Detail = 'second' | 'steady' | 'line';

export interface DetailLevel {
  readonly id: Detail;
  readonly label: string;
  /** The longest a beat without words may hold, seconds (what the checker allows). */
  readonly hold: number;
  /** The rule written into the brief. */
  readonly rule: string;
}

export const DETAIL_LEVELS: readonly DetailLevel[] = [
  {
    id: 'second', label: 'Every second', hold: 3,
    rule: 'Something new happens at least every 2 seconds in every scene: a new line, a new action, a reaction from someone else, a sound effect or a look. Most beats are 1 to 3 seconds long; a beat longer than 3 seconds must be a spoken line.',
  },
  {
    id: 'steady', label: 'Every 3–4 seconds', hold: 5,
    rule: 'Something new happens at least every 4 seconds in every scene (a line, an action, a reaction, a sound effect or a look). A beat without words never lasts longer than 5 seconds.',
  },
  {
    id: 'line', label: 'One beat per line', hold: 10,
    rule: 'Every line or action gets its own at= time window. A beat without words never lasts longer than 10 seconds.',
  },
];

export interface BriefConfig {
  readonly idea: string;
  readonly language: string;
  readonly style: MovieStyle;
  readonly format: 'Wide' | 'Vertical';
  /** The movie's length, seconds; null: the AI chooses. */
  readonly seconds: number | null;
  /** How many scenes; null: about one for every 30–90 seconds. */
  readonly scenes: number | null;
  readonly detail: Detail;
  /** Where the cast comes from: the script's own [CAST] lines, the AI's invention, or your words. */
  readonly cast: 'script' | 'invent' | 'custom';
  readonly castText: string;
  /** A video to match second by second (an AI tool that can watch videos opens it). */
  readonly video: string;
  readonly extra: string;
  /** Write a new script, or improve the one given. */
  readonly mode: 'write' | 'improve';
  /** The script on the page: its cast for cast=script, and what to improve in mode=improve. */
  readonly script: string;
}

export const BRIEF_DEFAULTS: BriefConfig = {
  idea: '', language: 'Hindi', style: '3d', format: 'Wide', seconds: 180, scenes: null, detail: 'second',
  cast: 'invent', castText: '', video: '', extra: '', mode: 'write', script: '',
};

/** A short scene written the way every scene must be, to show an AI tool how dense and exact it is. */
export const EXAMPLE_SCRIPT = `[TITLE]: Samosa Chor
[STYLE]: 3D
[FORMAT]: Wide
[MUSIC]: chase
[CAST]: Pappu | youth | orange hoodie, moustache | voice=man
[CAST]: Chintu | child | green shirt, curly hair | voice=child
[SCENE]: street | day | the chase | camera=chase | music=chase | length=12
[PLACE]: Pappu | x=0.30 | y=0.86 | face=right
[PLACE]: Chintu | x=0.70 | y=0.86 | face=left
[Pappu]: (surprised, shrug, at=0.0-2.0) [fade_in] [pop] Arre! Mera samosa kahan gaya?
[Chintu]: (laughing, points, at=2.0-4.5) [laugh] Ha ha! Woh dekho, bandar le gaya!
[Pappu]: (angry, run, at=4.5-6.0) [speed_lines] [dust] [whoosh] ♪
[Chintu]: (excited, jump, at=6.0-7.0) [boing] Bhaago bhaago!
[Pappu]: (shouting, hips, at=7.0-9.0) [zoom_in] [shake] Ruk jaa, samosa chor!
[Chintu]: (surprised, facepalm, at=9.0-10.0) [scratch] ♪
[NARRATOR]: (excited, at=10.0-12.0) Aur samosa? Bandar ke paas! [rimshot] [fade_out]`;

/** The example with this brief's own [STYLE] and [FORMAT] lines, so it never contradicts the brief it sits in. */
export function exampleFor(style: MovieStyle, format: 'Wide' | 'Vertical'): string {
  return EXAMPLE_SCRIPT
    .replace(/^\[STYLE\]: .*$/m, `[STYLE]: ${style === '3d' ? '3D' : '2D'}`)
    .replace(/^\[FORMAT\]: .*$/m, `[FORMAT]: ${format}`);
}

function languageLine(language: string): string {
  const l = language.trim() || 'Hindi';
  if (/^hindi$/i.test(l)) return 'Hindi, written in Devanagari (हिन्दी). Names and spoken words in Devanagari; every [TAG], emotion, action and sound-effect id stays in English exactly as in the reference.';
  if (/^hinglish$/i.test(l)) return 'Hinglish (Hindi in Roman letters). Every [TAG], emotion, action and sound-effect id stays in English exactly as in the reference.';
  return `${l}. Only the names, title and spoken words are in ${l}; every [TAG], emotion, action and sound-effect id stays in English exactly as in the reference.`;
}

/** The language as one short name for the sentence under the example. */
function languageName(language: string): string {
  const l = language.trim() || 'Hindi';
  return /^hindi$/i.test(l) ? 'Hindi (Devanagari)' : l;
}

/** The [CAST] lines a script already has, word for word. */
export function castLinesOf(script: string): string[] {
  return linesOf(scriptOf(script)).filter((l) => /^\s*\[(CAST|CHARACTERS?|पात्र)\]\s*:/i.test(l)).map((l) => l.trim());
}

/** The format reference: the app's own guide without its how-to paragraphs (the brief replaces them). */
function referenceOf(style: MovieStyle): string {
  const guide = scriptGuide(style);
  const at = guide.search(/^THIS IS THE (2D|3D) TEMPLATE/m);
  if (at < 0) return guide;
  const head = guide.split('\n').slice(0, 2).join('\n');
  return `${head}\n\n${guide.slice(at)}`;
}

/**
 * One text for any AI tool: what to write (your settings), the second-by-second rules, how to
 * answer, an example, then the whole format. With `found` (the checker's findings) and a script it
 * asks the tool to repair that script instead.
 */
export function buildBrief(config: BriefConfig, found: readonly ScriptIssue[] = []): string {
  const kind = config.style === '3d' ? '3D' : '2D';
  const level = DETAIL_LEVELS.find((d) => d.id === config.detail) ?? DETAIL_LEVELS[0];
  const total = config.seconds && config.seconds > 0 ? Math.round(config.seconds) : null;
  const mine = scriptOf(config.script).trim();
  const improving = config.mode === 'improve' && !!mine;
  const out: string[] = [];
  const add = (...l: string[]) => out.push(...l);

  add(
    'ANIMSTUDIO MOVIE CODE: a brief for an AI tool',
    '=============================================',
    'Paste this whole text into ChatGPT, Gemini, Claude or any AI chat. It is a movie written as code: every scene has a',
    'length, every line and action has a start and an end in seconds, so every second of the movie is written down.',
    'Copy the answer back into AnimStudio (Live movie → Movie code → Paste the AI\'s answer), then Make the movie.',
    '',
  );

  add('YOUR JOB');
  if (improving) {
    add(
      `Below is my ${kind} AnimStudio script and what AnimStudio's checker found in it. Repair it: fix every problem listed, add the`,
      'missing beats the checker asks for, and keep the story, the characters, the jokes and the style. Change only what is needed.',
      'Give me the whole repaired script.',
    );
  } else {
    add(`Write a ${kind} cartoon movie script for AnimStudio in the exact format below, with every second planned.`);
  }
  add('');

  add('THE BRIEF');
  add(`  Idea:      ${config.idea.trim() || '(I will tell you my idea in my next message)'}`);
  add(`  Language:  ${languageLine(config.language)}`);
  add(`  Style:     ${kind}${config.style === '3d' ? ' (modelled people, places and vehicles)' : ' (flat cartoons)'}`);
  add(`  Format:    ${config.format === 'Vertical' ? 'Vertical 9:16 (Shorts/Reels): at most 3 people on stage, short lines' : 'Wide 16:9'}`);
  if (total) {
    const scenes = config.scenes && config.scenes > 0
      ? `${Math.round(config.scenes)} scenes`
      : `about ${Math.max(1, Math.round(total / 60))} to ${Math.max(2, Math.round(total / 30))} scenes (one for every 30–90 seconds)`;
    add(`  Length:    ${clock(total)} (${total} seconds) in ${scenes}. The scene lengths add up to exactly ${total} seconds.`);
  } else {
    add(`  Length:    your choice (60 to 120 seconds is a good first movie)${config.scenes ? `, in ${Math.round(config.scenes)} scenes` : ''}.`);
  }
  add(`  Detail:    ${level.label}`);
  const cast = config.cast === 'script' ? castLinesOf(config.script) : [];
  if (cast.length) {
    add('  Cast:      use exactly these characters (keep these [CAST] lines word for word):', ...cast.map((c) => `             ${c}`));
  } else if (config.cast === 'custom' && config.castText.trim()) {
    add('  Cast:      these characters (give each one a [CAST] line: Name | role | look | voice=…):', ...config.castText.trim().split('\n').map((c) => `             ${c.trim()}`));
  } else {
    add('  Cast:      invent 2 to 5 characters. Give each a [CAST] line that says how they look (hair, beard, clothes with their colours).');
  }
  if (config.video.trim()) {
    add(
      `  Video:     ${config.video.trim()}`,
      '             If you can watch videos, watch this one and match it second by second: every scene\'s length= and every line\'s at=',
      '             follow the video\'s own timing. If you cannot watch videos, say so and wait for a transcript or a list of the beats.',
      '             (Use only a video you made or have the right to remake.)',
    );
  }
  if (config.extra.trim()) add(`  Also:      ${config.extra.trim().replace(/\n+/g, ' ')}`);
  add('');

  add(
    'SECOND-BY-SECOND RULES (the code every scene must follow)',
    '  1. Every [SCENE] line ends with length=<seconds>. The scene lengths add up to the movie length.',
    '  2. Every line and every action beat starts with (emotion, action, at=START-END). START and END are seconds on that scene\'s own',
    '     clock (0.0 is the start of the scene), with at most one decimal.',
    '  3. The windows tile the scene: the first starts at 0.0, each one starts exactly where the one before it ended, and the last',
    '     ends exactly at length=. No gaps, no overlaps, no skipped second.',
    '  4. A beat with no words (a move, a reaction, a look, a sound) is written with ♪ instead of words:',
    '       [Chintu]: (surprised, facepalm, at=9.0-10.0) [scratch] ♪',
    `  5. ${level.rule}`,
    `  6. Nobody on stage stands frozen: when someone else speaks, give the others a short reaction beat. No beat without words is held`,
    `     longer than ${level.hold} seconds.`,
    '  7. Put the camera, music and scene look on the [SCENE] line. Put sound effects and looks inside the beat, in the beat that',
    '     makes them happen ([shake] [flash] on the impact, [fade_in] on the first beat, [fade_out] on the last).',
    '  8. Use only the [tags], emotions, actions, cameras and music listed in the reference below. Never invent one.',
    config.style === '3d'
      ? '  9. This is the 3D template: describe each character\'s look in their [CAST] line and use the 3D places, vehicles and actions.'
      : '  9. This is the 2D template: [PLACE] lines say where each character stands and which way they face.',
    ' 10. Every character who speaks or acts has a [CAST] line, and every scene has a [PLACE] line for each of them.',
    '',
  );

  add(
    'HOW TO ANSWER',
    '  - Reply with the script only, as plain text: no markdown fences, no headings, no explanations, no "Sure!" or "Here is…". Lines starting',
    '    with # are notes. Every other line must be a [..]: line, because AnimStudio\'s narrator says any other line aloud.',
    '  - Order: [TITLE], [STYLE], [FORMAT], [MUSIC], every [CAST] line, then each scene: its [SCENE] line, its [PLACE] lines, its beats in time order.',
    '  - If your answer would be cut off, stop after a complete scene, write the single line "# CONTINUE?" and wait. When I say continue,',
    '    carry on with the next scene (no title or cast again).',
    '  - Before you answer, check silently: every scene has length=; each scene\'s windows start at 0.0 and end at length= with no gap or',
    '    overlap; the scene lengths add up to the movie length; every [tag] is in the reference; every speaker has a [CAST] line.',
    '',
    'A SHORT EXAMPLE (one 12-second scene, every second written)',
    ...exampleFor(config.style, config.format).split('\n').map((l) => `  ${l}`),
    `  (The example only shows the shape. Write your own story, with the names and the words in ${languageName(config.language)}.)`,
    '',
  );

  if (improving) {
    add('MY SCRIPT (repair this one)', '----- MY SCRIPT START -----', mine, '----- MY SCRIPT END -----', '');
    if (found.length) {
      add('WHAT THE CHECKER FOUND (fix every one)');
      for (const f of found) add(`  - ${f.message}`);
      add('');
    } else {
      add('The checker found no problems. Make it richer instead: add beats so something new happens as often as the rules say.', '');
    }
  }

  add('THE FORMAT (every word AnimStudio understands)', referenceOf(config.style));
  return out.join('\n');
}

// ───────────────────────────── tags ─────────────────────────────

/** Every tag a line can carry: sound effects and looks, as written in the guide. */
const KNOWN_TAGS: readonly string[] = [
  ...COMEDY_FX.map((f) => f.id as string),
  ...TRAILER_LOOKS.map((l) => l.tag.split(':')[0].trim()),
];

/** Tags people and AI tools write that mean one of ours. */
const TAG_SLIPS: Readonly<Record<string, string>> = {
  gunfire: 'gunshot', shot: 'gunshot', explode: 'explosion', blast: 'explosion', lightning: 'flash', thunder: 'flash',
  camerashake: 'shake', screenshake: 'shake', applause: 'cheer', cheering: 'cheer', rainfall: 'rain', fog: 'smoke',
  sirenwail: 'siren', punch: 'crash', kick: 'thud', slowmotion: 'glow', slowmo: 'glow',
};

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return row[b.length];
}

/** The tag we have that a tag we don't have most likely meant, or null when none is close. */
export function suggestTag(name: string): string | null {
  const key = name.toLowerCase().replace(/[^a-z]/g, '');
  if (key.length < 3) return null;
  const slip = TAG_SLIPS[key];
  if (slip) return slip;
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const tag of KNOWN_TAGS) {
    const d = distance(key, tag.replace(/[^a-z]/g, ''));
    if (d < bestDistance) { bestDistance = d; best = tag; }
  }
  return best && bestDistance <= (key.length >= 7 ? 2 : 1) ? best : null;
}

const TAG = /\[([^\]\n]{1,240})\]/g;

/** The [tags] in what a line says that name nothing we have (the movie would say them aloud). */
function unknownTags(words: string): { raw: string; name: string; rest: string }[] {
  const out: { raw: string; name: string; rest: string }[] = [];
  for (const m of words.matchAll(TAG)) {
    const [head, ...tail] = m[1].split(':');
    const name = head.trim();
    if (!name || !/^[\p{L}\p{M}\s_-]+$/u.test(name)) continue;
    if (fxFromTag(name) || lookFromTag(name)) continue;
    out.push({ raw: m[0], name, rest: tail.length ? `:${tail.join(':')}` : '' });
  }
  return out;
}

/** What a said line says: after its "[Name]:" lead and its (brackets). */
function wordsOf(line: string): { lead: string; words: string } {
  const directive = /^(\s*\[[^\]]+\]\s*:\s*)(.*)$/.exec(line);
  const plain = directive ? null : /^(\s*[^:[\]()]{1,40}:\s*)(.+)$/.exec(line);
  const lead = directive?.[1] ?? plain?.[1] ?? '';
  const rest = directive?.[2] ?? plain?.[2] ?? line;
  const paren = /^\s*\([^)]*\)\s*/.exec(rest);
  return { lead: lead + (paren ? paren[0] : ''), words: paren ? rest.slice(paren[0].length) : rest };
}

/** The script lines a tag can be on: every line said, and lines of only tags (which go with the next line). */
function tagLines(script: ComedyScript, lines: readonly string[]): number[] {
  const said = new Set(script.map.scenes.flatMap((s) => s.lineSources));
  lines.forEach((l, n) => {
    const t = l.trim();
    if (t && !t.startsWith('#') && !t.startsWith('//') && !/^\[[^\]]+\]\s*:/.test(t) && /^(\[[^\]\n]{1,240}\]\s*)+$/.test(t)) said.add(n);
  });
  return [...said].sort((a, b) => a - b);
}

// ───────────────────────────── reversed times ─────────────────────────────

const AT = /(^|[,;\s(])at\s*=\s*(\d+(?:\.\d+)?)\s*(-|–|to)\s*(\d+(?:\.\d+)?)(\s*s?)/i;

interface Reversed { readonly line: number; readonly was: string; readonly now: string }

/** Lines whose at= ends before it starts (the movie ignores them), with the same lines put right. */
function reversedWindows(lines: readonly string[]): { lines: string[]; found: Reversed[] } {
  const found: Reversed[] = [];
  const out = lines.map((line, n) => {
    const t = line.trim();
    if (!t || t.startsWith('#') || t.startsWith('//') || !/^\[[^\]]+\]\s*:/.test(t)) return line;
    const { lead } = wordsOf(line);
    const paren = /\(([^)]*)\)\s*$/.exec(lead);
    if (!paren) return line;
    const m = AT.exec(paren[1]);
    if (!m) return line;
    const a = Number(m[2]);
    const b = Number(m[4]);
    if (b > a) return line;
    const [from, to] = b < a ? [b, a] : [a, a + 1];
    found.push({ line: n + 1, was: `${m[2]}-${m[4]}`, now: `${sec(from)}-${sec(to)}` });
    const fixed = paren[1].replace(AT, `$1at=${sec(from)}-${sec(to)}`);
    return line.replace(paren[1], fixed);
  });
  return { lines: out, found };
}

// ───────────────────────────── reading windows ─────────────────────────────

/** One line of a scene with the window it is timed to (its own at=, else where the movie puts it). */
interface Win {
  readonly j: number;
  readonly who: string;
  start: number;
  end: number;
  readonly timed: boolean;
  readonly silent: boolean;
  readonly words: number;
  /** The script line it is on, 1-based. */
  readonly line: number;
}

function windowsOf(scene: StoryScene, ms: MovieScene, edit: SceneEdit | undefined, src: ScriptSceneSource): Win[] {
  return (scene.lines ?? []).map((l, j) => {
    const own = edit?.times?.[j];
    const eff = ms.timeline.lines[j];
    const body = bodyOf(l.text);
    return {
      j, who: who(l.speaker), start: own?.start ?? eff.start, end: own?.end ?? eff.end, timed: !!own,
      silent: body.silent, words: body.words, line: src.lineSources[j] + 1,
    };
  });
}

// ───────────────────────────── chat around a script ─────────────────────────────

/** A script line: [Name]: … or [KEY]: … */
const DIRECTIVE = /^\s*\[[^\]\n]+\]\s*:/;
/** Only tags ([shake] [zoom_in]) on a line of their own: they go with the next line said. */
const TAGS_ONLY = /^\s*(?:\[[^\]\n]{1,240}\]\s*)+$/;
const NOTE = /^\s*(?:#|\/\/)/;
const FENCE = /^\s*(?:`{3,}|~{3,})/;
/** The line an AI tool writes when its answer is cut short and it is waiting. */
const CONTINUE = /^\s*#+\s*continue\b[\s?!.]*$/i;
/** A bullet or number in front of a script line. */
const BULLET = /^(\s*)(?:[-*•]|\d+[.)])\s+(?=\[[^\]\n]+\]\s*:)/;
/** Formatting an AI tool adds: code fences, rules, **bold** headings, quotes, table rows, bullets, "Scene 2" headings. */
const MARKUP = /^\s*(?:`{3,}|~{3,}|[-*_=]{3,}\s*$|\*\*|__|>\s|\|\s|[-*•]\s|\d+[.)]\s|(?:scene|दृश्य)\s*\d+\b)/i;

type LineKind = 'blank' | 'note' | 'script' | 'plain';

/** What a line is to the movie: nothing, a note, a script line, or plain text (which the narrator would say). */
function kindOf(line: string): LineKind {
  if (!line.trim()) return 'blank';
  if (NOTE.test(line)) return 'note';
  return DIRECTIVE.test(line) || TAGS_ONLY.test(line) ? 'script' : 'plain';
}

interface Chatter {
  /** 1-based. */
  readonly line: number;
  readonly text: string;
  readonly where: 'before' | 'after' | 'formatting';
}

/**
 * Plain lines the narrator would say that are not the story: chat before and after the script, and formatting inside it.
 * A script with no [Name]: lines at all is a plain story the narrator tells, so nothing in it is chat.
 */
function chatterOf(lines: readonly string[]): { chatter: Chatter[]; plainInside: number[] } {
  const kinds = lines.map(kindOf);
  const first = kinds.indexOf('script');
  const last = kinds.lastIndexOf('script');
  const chatter: Chatter[] = [];
  const plainInside: number[] = [];
  if (first < 0) return { chatter, plainInside };
  kinds.forEach((kind, i) => {
    if (kind !== 'plain') return;
    const text = lines[i].trim();
    if (i < first) chatter.push({ line: i + 1, text, where: 'before' });
    else if (i > last) chatter.push({ line: i + 1, text, where: 'after' });
    else if (MARKUP.test(lines[i])) chatter.push({ line: i + 1, text, where: 'formatting' });
    else plainInside.push(i + 1);
  });
  return { chatter, plainInside };
}

const shorten = (text: string, max = 40) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Chat lines turned into notes (# …): the movie ignores them and nothing is lost. The line count stays the same. */
function dropChatter(lines: string[], changes: string[]): string[] {
  const { chatter } = chatterOf(lines);
  if (!chatter.length) return lines;
  const out = [...lines];
  for (const c of chatter) out[c.line - 1] = `# ${c.text}`;
  changes.push(chatter.length === 1
    ? `Line ${chatter[0].line}: turned into a note (it is not a script line, so the narrator would have said it).`
    : `Lines ${list(chatter.map((c) => c.line))}: turned into notes (they are not script lines, so the narrator would have said them).`);
  return out;
}

/** What an AI tool's answer comes to once the chat around the script is taken off. */
export interface CleanedReply {
  /** The script alone, ready to put in the script box ('' when the answer holds none). */
  readonly script: string;
  /** What was taken off, one line each. */
  readonly notes: readonly string[];
  /** The tool stopped after a scene and wrote "# CONTINUE?": it waits to be told to carry on. */
  readonly more: boolean;
}

/**
 * The script out of an AI tool's answer: from inside its code block (or blocks), without "Sure! Here is…" before or "Let me
 * know…" after, without ---, **bold** headings or bullet points, and without the "# CONTINUE?" line (said back as `more`).
 */
export function cleanReply(reply: string): CleanedReply {
  const notes: string[] = [];
  const all = reply.replace(/\r\n?/g, '\n').split('\n');
  const lastOf = (ls: readonly string[]) => [...ls].reverse().find((l) => l.trim()) ?? '';
  let more = CONTINUE.test(lastOf(all));

  // The script out of its code block(s).
  const blocks: string[][] = [];
  let open: string[] | null = null;
  let fences = 0;
  for (const l of all) {
    if (FENCE.test(l)) {
      fences++;
      if (open) { blocks.push(open); open = null; } else open = [];
    } else if (open) open.push(l);
  }
  if (open) blocks.push(open);
  const scripted = blocks.filter((b) => b.some((l) => kindOf(l) === 'script'));
  let lines: string[];
  if (scripted.length) {
    lines = scripted.flatMap((b, i) => (i ? ['', ...b] : b));
    notes.push(scripted.length === 1 ? 'Took the script out of its code block.' : `Joined ${scripted.length} code blocks into one script.`);
    more = more || CONTINUE.test(lastOf(lines));
  } else {
    lines = fences ? all.filter((l) => !FENCE.test(l)) : all;
  }
  if (lines.some((l) => CONTINUE.test(l))) lines = lines.filter((l) => !CONTINUE.test(l));

  // Bullets in front of script lines.
  let bullets = 0;
  lines = lines.map((l) => {
    if (!BULLET.test(l)) return l;
    bullets++;
    return l.replace(BULLET, '$1');
  });
  if (bullets) notes.push(`Took the bullet points off ${bullets} ${bullets === 1 ? 'line' : 'lines'}.`);

  // Chat before and after, formatting inside.
  const kinds = lines.map(kindOf);
  const first = kinds.indexOf('script');
  const last = kinds.lastIndexOf('script');
  if (first >= 0) {
    let chat = 0;
    let marks = 0;
    lines = lines.filter((l, i) => {
      if (kinds[i] !== 'plain') return true;
      if (i < first || i > last) { chat++; return false; }
      if (MARKUP.test(l)) { marks++; return false; }
      return true;
    });
    if (chat) notes.push(`Took off ${chat} ${chat === 1 ? 'line' : 'lines'} of chat before or after the script.`);
    if (marks) notes.push(`Took out ${marks} formatting ${marks === 1 ? 'line' : 'lines'} (such as --- or **headings**).`);
  }
  if (more) notes.push('The AI tool stopped after a scene and wrote "# CONTINUE?". Tell it "continue", then paste its next part and press "Add to my script".');

  const script = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { script: script ? `${script}\n` : '', notes, more };
}

/** The lines that start a script, before its first scene or spoken line. */
const HEADER = /^(?:TITLE|शीर्षक|STYLE|FORMAT|MUSIC|CAST|CHARACTERS?|पात्र|SETTINGS|TRAILER)$/i;
const CAST_KEY = /^(?:CAST|CHARACTERS?|पात्र)$/i;
const castName = (value: string) => value.split('|')[0].trim().toLowerCase();

/**
 * A later part of a script (the scenes the AI tool wrote after "continue") put after the script already there. The part's own
 * title, style, format and music lines, and cast lines for people already in the cast, are dropped; new cast lines go with the cast.
 */
export function joinParts(current: string, addition: string): string {
  const base = scriptOf(current);
  if (!base.trim()) return addition;
  const eol = eolOf(base);
  const have = linesOf(base).map((l) => l.trimEnd());
  while (have.length && !have[have.length - 1].trim()) have.pop();

  const keys = new Set<string>();
  const names = new Set<string>();
  let headerEnd = 0;
  let inHeader = true;
  have.forEach((l, i) => {
    const m = /^\s*\[([^\]\n]+)\]\s*:\s*(.*)$/.exec(l);
    if (!m) return;
    const key = m[1].trim();
    if (CAST_KEY.test(key)) names.add(castName(m[2]));
    else if (HEADER.test(key)) keys.add(key.toUpperCase());
    if (inHeader && HEADER.test(key)) headerEnd = i + 1;
    else if (inHeader) inHeader = false;
  });

  const part = linesOf(addition).map((l) => l.trimEnd());
  const firstBody = part.findIndex((l) => {
    const m = /^\s*\[([^\]\n]+)\]\s*:/.exec(l);
    return !!m && !HEADER.test(m[1].trim());
  });
  const head = firstBody < 0 ? part : part.slice(0, firstBody);
  const body = firstBody < 0 ? [] : part.slice(firstBody);
  const fresh: string[] = [];
  for (const l of head) {
    const m = /^\s*\[([^\]\n]+)\]\s*:\s*(.*)$/.exec(l);
    if (!m) continue;
    const key = m[1].trim();
    if (CAST_KEY.test(key)) {
      const name = castName(m[2]);
      if (name && !names.has(name)) { names.add(name); fresh.push(l.trim()); }
    } else if (!keys.has(key.toUpperCase())) {
      keys.add(key.toUpperCase());
      fresh.push(l.trim());
    }
  }
  const merged = [...have.slice(0, headerEnd), ...fresh, ...have.slice(headerEnd)];
  while (body.length && !body[0].trim()) body.shift();
  return `${[...merged, '', ...body].join(eol).replace(/\s+$/, '')}${eol}`;
}

// ───────────────────────────── checking ─────────────────────────────

export type IssueLevel = 'error' | 'warn' | 'info';

/** An automatic fix (repairScript). */
export type FixId =
  | 'drop-chatter' | 'fix-order' | 'fix-tags' | 'add-length' | 'fit-times' | 'clamp-ends' | 'trim-overlaps' | 'close-gaps' | 'time-all';

export interface ScriptIssue {
  readonly level: IssueLevel;
  readonly code: string;
  readonly scene: number | null;
  /** The script line it is on, 1-based. */
  readonly line: number | null;
  readonly message: string;
  /** The fix that repairs it by itself, when there is one. */
  readonly fix: FixId | null;
}

export interface WindowReport {
  readonly line: number;
  readonly who: string;
  readonly start: number;
  readonly end: number;
  readonly timed: boolean;
  readonly silent: boolean;
}

export interface SceneReport {
  readonly number: number;
  readonly headline: string;
  /** Where the scene starts in the movie, seconds. */
  readonly start: number;
  readonly length: number;
  /** The scene has its own length=. */
  readonly pinned: boolean;
  readonly windows: readonly WindowReport[];
  readonly gaps: readonly { start: number; end: number }[];
  /** The share of the scene (0–1) some line or beat is timed to. */
  readonly covered: number;
}

export interface ScriptReport {
  readonly scenes: readonly SceneReport[];
  readonly issues: readonly ScriptIssue[];
  /** The movie's length, seconds. */
  readonly seconds: number;
  readonly lines: number;
  readonly errors: number;
  readonly warnings: number;
}

export interface CheckOptions {
  /** The page's Action boost switch: on unless false. A long drink, gun or talk is then cut into beats by the movie itself. */
  readonly actionBoost?: boolean;
  /** How long the movie was meant to be, seconds (the brief's length). */
  readonly targetSeconds?: number | null;
  /** The longest a beat without words may hold, seconds. */
  readonly maxHold?: number;
  /** An empty stretch at least this long is a gap, seconds. */
  readonly minGap?: number;
}

const MIN_GAP = 0.75;
const OVERLAP = 0.3;
const MAX_AUTO_GAP = 8;
const MIN_LINE = 0.4;

const covered = (wins: readonly Win[], length: number): number => {
  if (length <= 0) return 0;
  let reach = 0;
  let sum = 0;
  for (const w of [...wins].sort((a, b) => a.start - b.start)) {
    const start = Math.max(reach, Math.max(0, w.start));
    const end = Math.min(length, w.end);
    if (end > start) { sum += end - start; reach = end; }
  }
  return Math.min(1, sum / length);
};

const gapsOf = (wins: readonly Win[], length: number | null, minGap: number): { start: number; end: number }[] => {
  const out: { start: number; end: number }[] = [];
  let reach = 0;
  for (const w of [...wins].sort((a, b) => a.start - b.start)) {
    if (w.start - reach >= minGap) out.push({ start: reach, end: w.start });
    reach = Math.max(reach, w.end);
  }
  if (length !== null && length - reach >= minGap) out.push({ start: reach, end: length });
  return out;
};

/** Reads a script the way the movie does and says what would go wrong, scene by scene and line by line. */
export function analyseScript(source: string, options: CheckOptions = {}): ScriptReport {
  const maxHold = options.maxHold ?? DETAIL_LEVELS[0].hold;
  const minGap = options.minGap ?? MIN_GAP;
  const raw = linesOf(scriptOf(source));
  const issues: ScriptIssue[] = [];
  const add = (i: Omit<ScriptIssue, 'fix'> & { fix?: FixId }) => issues.push({ ...i, fix: i.fix ?? null });

  const reversed = reversedWindows(raw);
  for (const r of reversed.found) {
    add({ level: 'error', code: 'reversed', scene: null, line: r.line, fix: 'fix-order',
      message: `Line ${r.line}: at=${r.was} ends before it starts, so the movie ignores its time. It should be at=${r.now}.` });
  }
  // Lines that are not script lines, which the narrator would say aloud.
  const { chatter, plainInside } = chatterOf(raw);
  for (const c of chatter) {
    const what = c.where === 'before' ? 'chat before the script' : c.where === 'after' ? 'chat after the script' : 'formatting, not a script line';
    add({ level: 'warn', code: 'chatter', scene: null, line: c.line, fix: 'drop-chatter',
      message: `Line ${c.line} ("${shorten(c.text)}") is ${what}, so the narrator would say it aloud.` });
  }
  if (plainInside.length) {
    add({ level: 'info', code: 'plain-line', scene: null, line: plainInside[0],
      message: `${plainInside.length === 1 ? 'Line' : 'Lines'} ${list(plainInside)} ${plainInside.length === 1 ? 'has' : 'have'} no [Name]:, so the narrator says ${plainInside.length === 1 ? 'it' : 'them'}. Write [Narrator]: in front if that is what you mean.` });
  }
  const text = reversed.lines.join('\n');
  const script = parseComedyScript(text);
  const plan = planOf(script);
  const scenes: SceneReport[] = [];
  let lineCount = 0;

  script.scenes.forEach((scene, i) => {
    const ms = plan[i];
    const edit = script.edits[scene.number];
    const src = script.map.scenes[i];
    const wins = windowsOf(scene, ms, edit, src);
    lineCount += wins.length;
    const pinned = !!edit?.seconds;
    const length = ms.duration;
    const timed = wins.filter((w) => w.timed);
    const untimed = wins.filter((w) => !w.timed);
    const partial = timed.length > 0 && untimed.length > 0;
    const maxEnd = timed.length ? Math.max(...timed.map((w) => w.end)) : 0;
    const here = `Scene ${scene.number}`;

    // The scene's length.
    if (timed.length && !pinned) {
      const want = ceil1(maxEnd);
      if (maxEnd > scene.estimatedSeconds + 0.05) {
        add({ level: 'error', code: 'no-length', scene: scene.number, line: src.sceneLine === null ? null : src.sceneLine + 1, fix: 'add-length',
          message: `${here} has times up to ${sec(maxEnd)} s but no length=, so the movie squeezes them into about ${sec(scene.estimatedSeconds)} s (it guesses from the words). Add length=${sec(want)}.` });
      } else if (Math.abs(want - scene.estimatedSeconds) > 0.5) {
        add({ level: 'warn', code: 'no-length', scene: scene.number, line: src.sceneLine === null ? null : src.sceneLine + 1, fix: 'add-length',
          message: `${here} has no length=, so its length (about ${sec(scene.estimatedSeconds)} s) comes from the words, not from your times, which end at ${sec(maxEnd)} s. Add length=${sec(want)}.` });
      }
    }
    // Some lines timed, some not.
    if (partial) {
      add({ level: 'warn', code: 'partial', scene: scene.number, line: untimed[0].line, fix: 'fit-times',
        message: `${here}: ${untimed.length === 1 ? 'line' : 'lines'} ${list(untimed.map((w) => w.line))} ${untimed.length === 1 ? 'has' : 'have'} no at= time while the others do, so the movie guesses ${untimed.length === 1 ? 'its' : 'their'} time and may put ${untimed.length === 1 ? 'it' : 'them'} on top of the others.` });
    }
    // Times past the scene's end.
    if (pinned) {
      for (const w of timed) {
        if (w.end <= length + 0.05) continue;
        if (w.start > length - MIN_LINE) {
          add({ level: 'error', code: 'after-end', scene: scene.number, line: w.line,
            message: `${here}, line ${w.line} (${w.who}) starts at ${sec(w.start)} s but the scene ends at ${sec(length)} s, so it is never seen. Move it into the scene or lengthen the scene.` });
        } else {
          add({ level: 'warn', code: 'past-end', scene: scene.number, line: w.line, fix: 'clamp-ends',
            message: `${here}, line ${w.line} (${w.who}) runs to ${sec(w.end)} s but the scene ends at ${sec(length)} s, so it is cut off.` });
        }
      }
    }
    // Empty seconds and lines on top of each other (only when the times are the script's own).
    const sorted = [...(partial ? timed : wins)].filter((w) => timed.length > 0).sort((a, b) => a.start - b.start || a.end - b.end);
    const gaps = timed.length ? gapsOf(partial ? [] : sorted, partial ? null : (pinned ? length : null), minGap) : [];
    for (const g of gaps) {
      const span = g.end - g.start;
      add({ level: 'warn', code: 'gap', scene: scene.number, line: null, fix: span <= MAX_AUTO_GAP ? 'close-gaps' : undefined,
        message: `${here}: nothing happens from ${sec(g.start)} s to ${sec(g.end)} s (${sec(span)} s empty).${span <= MAX_AUTO_GAP ? ' Write a beat for it, or let the fix hold the pose before it.' : ' That is too long to hold a pose: write beats for it.'}` });
    }
    for (let a = 0; a < sorted.length; a++) {
      for (let b = a + 1; b < sorted.length; b++) {
        const x = sorted[a];
        const y = sorted[b];
        if (y.start >= x.end - OVERLAP) continue;
        const over = Math.min(x.end, y.end) - y.start;
        if (over <= OVERLAP) continue;
        // A title [CARD] and the narrator's fanfare are both the narrator, timed together on purpose.
        if (x.who === 'Narrator' && y.who === 'Narrator') continue;
        const same = x.who === y.who;
        add({ level: same ? 'warn' : 'info', code: same ? 'overlap-same' : 'overlap', scene: scene.number, line: y.line, fix: same || over <= 0.5 ? 'trim-overlaps' : undefined,
          message: same
            ? `${here}: ${x.who} has two lines at once: line ${x.line} (${sec(x.start)}–${sec(x.end)} s) and line ${y.line} (${sec(y.start)}–${sec(y.end)} s).`
            : `${here}: ${x.who} (line ${x.line}) and ${y.who} (line ${y.line}) are timed together for ${sec(over)} s. That works for a reaction; if it is a mistake, move one of them.` });
      }
    }
    // What a line asks of its time.
    for (const w of timed) {
      const dur = w.end - w.start;
      const need = speechSeconds(w.words);
      if (!w.silent && w.words >= 3 && dur < need * 0.75) {
        add({ level: 'warn', code: 'fast-speech', scene: scene.number, line: w.line,
          message: `${here}, line ${w.line} (${w.who}): ${w.words} words in ${sec(dur)} s is too fast to say; it needs about ${sec(ceil1(need))} s.` });
      } else if (!w.silent && dur - need > 6 && dur > need * 2.5) {
        add({ level: 'info', code: 'long-pause', scene: scene.number, line: w.line,
          message: `${here}, line ${w.line} (${w.who}): the words take about ${sec(ceil1(need))} s but the line is held for ${sec(dur)} s. Add beats for the rest.` });
      } else if (w.silent && dur > maxHold) {
        const auto = options.actionBoost === false ? null : autoBeats(directScene(ms), w.start, w.end);
        if (auto) {
          const kinds = [...new Set(auto)];
          add({ level: 'info', code: 'auto-beats', scene: scene.number, line: w.line,
            message: `${here}, line ${w.line} (${w.who}): held for ${sec(dur)} s, so the movie cuts it into ${auto.length} beats by itself (${kinds.join(', ')}), each with its own sound and camera. Write your own beats to choose them.` });
        } else {
          add({ level: dur > maxHold * 2 ? 'warn' : 'info', code: 'hold', scene: scene.number, line: w.line,
            message: `${here}, line ${w.line} (${w.who}): the same beat is held for ${sec(dur)} s with nothing new. Split it into beats of ${sec(maxHold)} s or less (an action, a sound, a look or a reaction from someone else).` });
        }
      }
    }
    scenes.push({
      number: scene.number, headline: scene.headline, start: ms.start, length, pinned,
      windows: wins.map((w) => ({ line: w.line, who: w.who, start: w.start, end: w.end, timed: w.timed, silent: w.silent })),
      gaps, covered: covered(wins, length),
    });
  });

  // Tags that are not ours: said aloud by the movie.
  for (const n of tagLines(script, reversed.lines)) {
    const { words } = wordsOf(reversed.lines[n]);
    const owner = script.map.scenes.find((s) => s.lineSources.includes(n))?.number ?? null;
    for (const t of unknownTags(words)) {
      const near = suggestTag(t.name);
      add({ level: 'warn', code: 'unknown-tag', scene: owner, line: n + 1, fix: 'fix-tags',
        message: `Line ${n + 1}: ${t.raw} is not a tag we have, so it would be spoken as words.${near ? ` Did you mean [${near}]?` : ' It will be taken out.'}` });
    }
  }
  // The whole movie.
  const seconds = plan.length ? plan[plan.length - 1].start + plan[plan.length - 1].duration : 0;
  const target = options.targetSeconds ?? null;
  if (target && target > 0 && Math.abs(seconds - target) > Math.max(5, target * 0.05)) {
    add({ level: 'warn', code: 'total', scene: null, line: null,
      message: `The scenes add up to ${clock(seconds)} (${sec(seconds)} s) but you asked for ${clock(target)} (${sec(target)} s). Change a scene's length= or ask the AI tool for ${seconds < target ? 'more' : 'fewer'} beats.` });
  }
  const unTimedScenes = script.scenes.filter((_, i) => !windowsOf(script.scenes[i], plan[i], script.edits[script.scenes[i].number], script.map.scenes[i]).some((w) => w.timed));
  if (script.scenes.length && unTimedScenes.length === script.scenes.length) {
    add({ level: 'info', code: 'untimed', scene: null, line: null, fix: 'time-all',
      message: 'No line has an at= time, so the movie spreads each scene\'s lines by how long they are. To write every second down, give each line a start and an end (the "write a time into every line" fix does it).' });
  } else if (unTimedScenes.length) {
    add({ level: 'info', code: 'untimed', scene: null, line: null, fix: 'time-all',
      message: `Scene${unTimedScenes.length === 1 ? '' : 's'} ${list(unTimedScenes.map((s) => s.number))} ${unTimedScenes.length === 1 ? 'has' : 'have'} no at= times: ${unTimedScenes.length === 1 ? 'its' : 'their'} lines are spread by length. The "write a time into every line" fix writes them down.` });
  }
  issues.sort((a, b) => (a.scene ?? 0) - (b.scene ?? 0) || (a.line ?? 0) - (b.line ?? 0));
  return {
    scenes, issues, seconds, lines: lineCount,
    errors: issues.filter((x) => x.level === 'error').length,
    warnings: issues.filter((x) => x.level === 'warn').length,
  };
}

// ───────────────────────────── repairing ─────────────────────────────

export interface RepairOptions extends CheckOptions {
  /** Which fixes to make; DEFAULT_FIXES when left out. */
  readonly fixes?: readonly FixId[];
  /** The longest empty stretch to close by holding the pose before it, seconds. */
  readonly maxAutoGap?: number;
}

export interface RepairResult {
  readonly script: string;
  /** What was changed, one line each. */
  readonly changes: readonly string[];
  /** What is still wrong after the fixes (the ones that need new beats or a decision). */
  readonly remaining: readonly ScriptIssue[];
}

/**
 * The fixes that only write down what the movie already does or what the script plainly meant. The other two change
 * what is seen, so they are asked for: close-gaps (a pose is held through an empty stretch) and time-all (every line
 * gets the time the movie spreads it to).
 */
export const DEFAULT_FIXES: readonly FixId[] = ['drop-chatter', 'fix-order', 'fix-tags', 'add-length', 'fit-times', 'clamp-ends', 'trim-overlaps'];

/** Shares `to - from` seconds among lines by their weights, each at least MIN_LINE; null when there is no room. */
function distribute(weights: readonly number[], from: number, to: number): { start: number; end: number }[] | null {
  const n = weights.length;
  const span = to - from;
  if (!n || span < MIN_LINE * n) return null;
  const total = weights.reduce((a, b) => a + b, 0) || n;
  const free = span - MIN_LINE * n;
  const out: { start: number; end: number }[] = [];
  let at = from;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    acc += weights[k];
    const end = k === n - 1 ? to : Math.max(at + MIN_LINE, r1(from + MIN_LINE * (k + 1) + (free * acc) / total));
    out.push({ start: at, end });
    at = end;
  }
  return out;
}

/** Unknown tags renamed to the nearest one we have, or taken out. */
function fixTags(lines: string[], changes: string[]): string[] {
  const out = [...lines];
  for (const n of tagLines(parseComedyScript(lines.join('\n')), lines)) {
    const { lead, words } = wordsOf(out[n]);
    let fixed = words;
    for (const t of unknownTags(words)) {
      const near = suggestTag(t.name);
      fixed = fixed.replace(t.raw, near ? `[${near}${t.rest}]` : '');
      changes.push(near ? `Line ${n + 1}: ${t.raw} → [${near}${t.rest}]` : `Line ${n + 1}: took out ${t.raw} (not a tag we have)`);
    }
    if (fixed !== words) out[n] = `${lead}${fixed.replace(/\s{2,}/g, ' ').trimEnd()}`;
  }
  return out;
}

/** The times: lengths, missing times, ends, overlaps and gaps, written into the lines that change. */
function fixTiming(lines: string[], on: ReadonlySet<FixId>, options: RepairOptions, changes: string[]): string[] {
  const minGap = options.minGap ?? MIN_GAP;
  const maxGap = options.maxAutoGap ?? MAX_AUTO_GAP;
  const script = parseComedyScript(lines.join('\n'));
  const plan = planOf(script);
  const out = [...lines];
  const before = new Map<number, string[]>();

  script.scenes.forEach((scene, i) => {
    const ms = plan[i];
    const edit = script.edits[scene.number];
    const src = script.map.scenes[i];
    const wins = windowsOf(scene, ms, edit, src);
    const first = wins.map((w) => ({ start: w.start, end: w.end, timed: w.timed }));
    const timed0 = wins.filter((w) => w.timed);
    const here = `Scene ${scene.number}`;
    let pinned = !!edit?.seconds;
    let length = ms.duration;
    let newLength: number | null = null;
    // A scene with no times at all gets every line's time, and its length.
    if (on.has('time-all') && !timed0.length && wins.length) {
      ms.timeline.lines.forEach((l, j) => { wins[j].start = r1(l.start); wins[j].end = r1(l.end); (wins[j] as { timed: boolean }).timed = true; });
      if (!pinned) { newLength = r1(ms.duration); length = newLength; pinned = true; }
      changes.push(`${here}: wrote a time into every line${newLength !== null ? ` and length=${sec(newLength)}` : ''}.`);
    }
    const timed = () => wins.filter((w) => w.timed);
    // The length the times need.
    if (on.has('add-length') && timed().length && !pinned) {
      const want = ceil1(Math.max(...timed().map((w) => w.end)));
      if (Math.abs(want - scene.estimatedSeconds) > 0.5 || want > scene.estimatedSeconds) {
        newLength = want; length = want; pinned = true;
        changes.push(`${here}: added length=${sec(want)} (its times run to ${sec(want)} s).`);
      }
    }
    // Lines with no time between lines that have one.
    if (on.has('fit-times') && timed().length && wins.some((w) => !w.timed) && pinned) {
      const fitted: number[] = [];
      let k = 0;
      while (k < wins.length) {
        if (wins[k].timed) { k++; continue; }
        let e = k;
        while (e + 1 < wins.length && !wins[e + 1].timed) e++;
        const run = wins.slice(k, e + 1);
        const from = k > 0 ? wins[k - 1].end : 0;
        const to = e + 1 < wins.length ? wins[e + 1].start : length;
        const weights = run.map((w) => Math.max(1, w.words * 6));
        const spread = distribute(weights, from, to);
        if (spread) {
          run.forEach((w, x) => { w.start = spread[x].start; w.end = spread[x].end; (w as { timed: boolean }).timed = true; fitted.push(w.line); });
        }
        k = e + 1;
      }
      if (fitted.length) changes.push(`${here}: gave ${fitted.length === 1 ? 'line' : 'lines'} ${list(fitted)} a time in the free seconds between the others.`);
    }
    // Ends past the scene.
    if (on.has('clamp-ends') && pinned) {
      let n = 0;
      for (const w of wins) {
        if (w.timed && w.end > length + 0.05 && w.start <= length - MIN_LINE) { w.end = length; n++; }
      }
      if (n) changes.push(`${here}: pulled ${n} ${n === 1 ? 'line' : 'lines'} back inside the ${sec(length)} s scene.`);
    }
    // Lines on top of each other.
    if (on.has('trim-overlaps')) {
      const order = wins.filter((w) => w.timed).sort((a, b) => a.start - b.start || a.end - b.end);
      let n = 0;
      for (let k = 1; k < order.length; k++) {
        const a = order[k - 1];
        const b = order[k];
        const over = a.end - b.start;
        if (over <= OVERLAP || !(a.who === b.who || over <= 0.5) || (a.who === 'Narrator' && b.who === 'Narrator')) continue;
        if (b.end - a.end >= MIN_LINE) { b.start = a.end; n++; }
        else if (b.start - a.start >= MIN_LINE) { a.end = b.start; n++; }
      }
      if (n) changes.push(`${here}: moved ${n} ${n === 1 ? 'line' : 'lines'} so two lines are not said at once.`);
    }
    // Empty seconds: the pose before them is held.
    if (on.has('close-gaps') && timed().length && wins.every((w) => w.timed)) {
      const order = [...wins].sort((a, b) => a.start - b.start || a.end - b.end);
      let closed = 0;
      let total = 0;
      for (let k = 1; k < order.length; k++) {
        const gap = order[k].start - order[k - 1].end;
        if (gap >= minGap && gap <= maxGap) { order[k - 1].end = order[k].start; closed++; total += gap; }
      }
      const head = order[0];
      if (head.start >= minGap && head.start <= maxGap && head.silent) { total += head.start; head.start = 0; closed++; }
      const tail = order[order.length - 1];
      if (pinned && length - tail.end >= minGap && length - tail.end <= maxGap) { total += length - tail.end; tail.end = length; closed++; }
      if (closed) changes.push(`${here}: closed ${closed} empty ${closed === 1 ? 'stretch' : 'stretches'} (${sec(total)} s in all) by holding the pose before ${closed === 1 ? 'it' : 'each'}.`);
    }
    // Write what changed.
    wins.forEach((w, j) => {
      const was = first[j];
      if (!w.timed || (was.timed && Math.abs(was.start - w.start) < 1e-6 && Math.abs(was.end - w.end) < 1e-6)) return;
      const n = src.lineSources[j];
      out[n] = rewriteLine(out[n], { times: { [j]: { start: w.start, end: w.end } } }, j);
    });
    if (newLength !== null) {
      if (src.sceneLine !== null) {
        out[src.sceneLine] = rewriteSceneLine(out[src.sceneLine], { seconds: newLength, backdrop: edit?.backdrop ?? null });
      } else {
        before.set(src.firstLine, [...(before.get(src.firstLine) ?? []), rewriteSceneLine(`[SCENE]: ${scene.headline}`, { seconds: newLength })]);
      }
    }
  });
  if (!before.size) return out;
  return out.flatMap((l, n) => [...(before.get(n) ?? []), l]);
}

/** Makes every fix asked for (all but time-all by default) and says what changed and what is left. */
export function repairScript(source: string, options: RepairOptions = {}): RepairResult {
  if (readTemplate(source).template) return { script: source, changes: [], remaining: analyseScript(source, options).issues };
  const on = new Set(options.fixes ?? DEFAULT_FIXES);
  const eol = eolOf(source);
  const changes: string[] = [];
  let lines = linesOf(source);
  if (on.has('drop-chatter')) lines = dropChatter(lines, changes);
  if (on.has('fix-order')) {
    const swapped = reversedWindows(lines);
    lines = swapped.lines;
    for (const r of swapped.found) changes.push(`Line ${r.line}: at=${r.was} → at=${r.now}`);
  }
  if (on.has('fix-tags')) lines = fixTags(lines, changes);
  lines = fixTiming(lines, on, options, changes);
  const script = lines.join(eol);
  return { script, changes, remaining: analyseScript(script, options).issues };
}

// ───────────────────────────── second by second ─────────────────────────────

/** One second of the movie with who is on stage and how it is filmed, as well as what is said, heard and shown. */
export interface Beat extends TimelineSecond {
  readonly onStage: readonly string[];
  readonly camera: string;
  readonly music: string | null;
}

/** Every second of the movie the script makes, from the script alone (with the Action boost's beats unless `actionBoost` is false). */
export function beatSheet(source: string, options: { readonly actionBoost?: boolean } = {}): Beat[] {
  const script = parseComedyScript(scriptOf(source));
  const plan = directedPlan(script, options.actionBoost);
  return secondBySecond(plan).map((s) => {
    const scene = plan[s.scene - 1];
    const sceneLooks = (script.looks[s.scene] ?? []).map((l) => l as string);
    return {
      ...s,
      looks: [...new Set([...s.looks, ...sceneLooks])],
      onStage: scene ? scene.stage : [],
      camera: script.cameras[s.scene] ?? 'auto',
      music: script.music[s.scene] ?? script.musicDefault ?? null,
    };
  });
}

const clip = (text: string, max = 70) => {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** The beats as plain text, one line per second under a heading for each scene. */
export function beatsText(beats: readonly Beat[]): string {
  const out: string[] = [];
  let scene = 0;
  for (const b of beats) {
    if (b.scene !== scene) {
      scene = b.scene;
      out.push('', `SCENE ${b.scene} · ${b.place} · camera ${b.camera}${b.music ? ` · music ${b.music}` : ''} · on stage: ${b.onStage.join(', ') || 'no one'}`);
    }
    const said = b.speaking
      .map((p) => `${p.speaker ?? '?'}${p.emotion || p.action ? ` (${[p.emotion, p.action].filter(Boolean).join(', ')})` : ''}: ${clip(p.text) || '♪'}`)
      .join(' / ') || '(no one speaks)';
    const more = [
      b.soundEffects.length ? `sounds: ${b.soundEffects.map((f) => f.effect).join(', ')}` : '',
      b.looks.length ? `looks: ${b.looks.join(', ')}` : '',
    ].filter(Boolean);
    out.push(`${b.clock}  ${said}${more.length ? ` | ${more.join(' | ')}` : ''}`);
  }
  return out.join('\n').trim();
}

/** The beats as CSV for a spreadsheet: one row per second. */
export function beatsCsv(beats: readonly Beat[]): string {
  const rows = [['second', 'clock', 'scene', 'place', 'scene_time', 'on_stage', 'camera', 'music', 'speaking', 'sounds', 'looks']];
  for (const b of beats) {
    rows.push([
      String(b.t), b.clock, String(b.scene), b.place, String(b.sceneTime), b.onStage.join(' / '), b.camera, b.music ?? '',
      b.speaking.map((p) => `${p.speaker ?? '?'}${p.emotion || p.action ? ` (${[p.emotion, p.action].filter(Boolean).join(', ')})` : ''}: ${p.text}`).join(' / '),
      b.soundEffects.map((f) => f.effect).join(' / '), b.looks.join(' / '),
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export interface TrackEntry {
  readonly scene: number;
  /** On the movie's clock, seconds. */
  readonly start: number;
  readonly end: number;
  readonly emotion: string | null;
  readonly action: string | null;
  readonly says: string;
}

export interface CharacterTrack {
  readonly who: string;
  readonly entries: readonly TrackEntry[];
  /** Seconds the character has a line or beat of their own. */
  readonly acting: number;
  /** Seconds they are on stage (the scenes they are in). */
  readonly onStage: number;
}

/** What each character does through the movie, in order, read from the script (long actions as the beats the Action boost cuts them into). */
export function characterTracks(source: string, options: { readonly actionBoost?: boolean } = {}): CharacterTrack[] {
  const script = parseComedyScript(scriptOf(source));
  const plan = directedPlan(script, options.actionBoost);
  const tracks = new Map<string, { entries: TrackEntry[]; acting: number; onStage: number }>();
  const track = (name: string) => {
    let t = tracks.get(name);
    if (!t) { t = { entries: [], acting: 0, onStage: 0 }; tracks.set(name, t); }
    return t;
  };
  for (const ms of plan) {
    for (const name of ms.stage) track(name).onStage += ms.duration;
    for (const l of (ms.staged ?? ms.timeline).lines) {
      const id = l.line.speaker;
      const name = id > 0 ? ms.stage[id - 1] : id === 0 ? 'Narrator' : null;
      if (!name) continue;
      const t = track(name);
      t.entries.push({
        scene: ms.number, start: r1(ms.start + l.start), end: r1(ms.start + l.end),
        emotion: l.line.emotion || null, action: l.line.gesture || null, says: bodyOf(l.line.text).text,
      });
      t.acting += l.end - l.start;
    }
  }
  return [...tracks.entries()].map(([name, t]) => ({ who: name, entries: t.entries, acting: r1(t.acting), onStage: r1(t.onStage) }));
}
