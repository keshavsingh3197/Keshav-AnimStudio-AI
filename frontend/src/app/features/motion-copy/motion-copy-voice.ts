/**
 * The voice half of Motion Copy's timeline. The video's subtitles (SRT or WebVTT) say who speaks when; each speaker
 * is handed to one of the animated characters, and while their line plays that character's mouth moves in time with
 * it, on top of the motion copied from the person. The video's own audio stays as the voice.
 */

/** Largest subtitle file read (a feature film's SRT is well under this). */
export const MAX_SUBTITLE_CHARS = 2_000_000;
/** Most lines kept from one subtitle file. */
export const MAX_VOICE_LINES = 5_000;
/** Animated characters a speaker can be given to (character A and character B). */
export const VOICE_SLOTS = 2;
/** Assignment meaning "nobody on stage says these lines". */
export const NO_SLOT = -1;

export interface VoiceLine {
  start: number;
  end: number;
  /** Speaker name from the subtitles, or '' when the cue names nobody. */
  speaker: string;
  text: string;
}

export type SubtitleParse = { ok: true; lines: VoiceLine[]; speakers: string[] } | { ok: false; message: string };

const TIME = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;
const ARROW = /-->/;

function seconds(stamp: string): number | null {
  const m = TIME.exec(stamp);
  if (!m) return null;
  const [, h, min, s, frac] = m;
  return (h ? Number(h) * 3600 : 0) + Number(min) * 60 + Number(s) + Number(frac.padEnd(3, '0')) / 1000;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '', rlm: '' };

/** WebVTT's escaped characters back to plain text (unknown entities are left as written). */
function decodeEntities(s: string): string {
  return s.replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm);/g, (_, name: string) => ENTITIES[name]);
}

/** A cue's speaker and words: WebVTT `<v Name>` voice tags, or a leading `Name:` / `[Name]` label. Tags are dropped. */
function speakerAndText(raw: string): { speaker: string; text: string } {
  let speaker = '';
  const voice = /<v(?:\.[^\s>]+)?\s+([^>]{1,40})>/i.exec(raw);
  if (voice) speaker = voice[1].trim();
  let text = decodeEntities(raw.replace(/<[^>]{0,80}>/g, ' ').replace(/\{[^}]{0,80}\}/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  if (!speaker) {
    const label = /^(?:\[([^\]]{1,30})\]|([\p{L}][\p{L}\p{M}0-9 .'-]{0,29}):)\s+(.+)$/u.exec(text);
    if (label) {
      speaker = (label[1] ?? label[2]).trim();
      text = label[3].trim();
    }
  }
  return { speaker, text };
}

/** Reads SRT or WebVTT text into timed lines with speakers, in time order. */
export function parseSubtitles(raw: string | null | undefined): SubtitleParse {
  const source = (raw ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  if (!source.trim()) return { ok: false, message: 'The subtitle file is empty.' };
  if (source.length > MAX_SUBTITLE_CHARS) return { ok: false, message: 'That subtitle file is too large.' };

  const lines: VoiceLine[] = [];
  for (const block of source.split(/\n{2,}/)) {
    const rows = block.split('\n').map((r) => r.trim()).filter(Boolean);
    const at = rows.findIndex((r) => ARROW.test(r));
    if (at < 0) continue;
    const [from, to] = rows[at].split(ARROW);
    const start = seconds(from);
    const end = seconds(to ?? '');
    if (start === null || end === null || end <= start) continue;
    const { speaker, text } = speakerAndText(rows.slice(at + 1).join(' '));
    // A pure sound tag ("[thunder]") is not speech.
    if (!text || /^[[(♪].*[\])♪]$/.test(text)) continue;
    lines.push({ start, end, speaker, text: text.slice(0, 400) });
    if (lines.length >= MAX_VOICE_LINES) break;
  }
  if (!lines.length) return { ok: false, message: 'No timed lines were found. Use an .srt or .vtt subtitle file.' };

  lines.sort((a, b) => a.start - b.start);
  const speakers: string[] = [];
  for (const l of lines) if (!speakers.includes(l.speaker)) speakers.push(l.speaker);
  return { ok: true, lines, speakers };
}

/**
 * First guess at who says what: the first speaker to talk goes to character A, the second to character B, the rest
 * to nobody. Unnamed lines count as one speaker.
 */
export function defaultVoiceCast(speakers: readonly string[], slots = VOICE_SLOTS): Record<string, number> {
  const cast: Record<string, number> = {};
  speakers.forEach((s, i) => (cast[s] = i < slots ? i : NO_SLOT));
  return cast;
}

/** The line playing at `t` (the latest-starting one when cues overlap), or null in a pause. */
export function lineAt(lines: readonly VoiceLine[], t: number): VoiceLine | null {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  // Walk back past cues that already ended (a long earlier cue may still be playing).
  for (let i = found; i >= 0 && i > found - 8; i--) {
    if (t < lines[i].end) return lines[i];
  }
  return null;
}

/**
 * How open a character's mouth is at `t`: null when the character isn't speaking (the motion decides), otherwise a
 * syllable-paced open/close between about 0.15 and 0.95, eased in and out at the line's edges. The pace follows the
 * line's length, so a fast line chatters and a slow one drawls. Deterministic, so a frame always looks the same.
 */
export function mouthAt(lines: readonly VoiceLine[], cast: Readonly<Record<string, number>>, slot: number, t: number): number | null {
  const line = lineAt(lines, t);
  if (!line || (cast[line.speaker] ?? NO_SLOT) !== slot) return null;
  const duration = line.end - line.start;
  const syllables = Math.max(1, Math.round(line.text.replace(/\s+/g, '').length / 2.6));
  const rate = Math.min(7, Math.max(2, syllables / duration)); // syllables per second, kept natural
  const local = t - line.start;
  const edge = Math.min(1, local / 0.08, (line.end - t) / 0.08);
  const wave = Math.abs(Math.sin(Math.PI * rate * local));
  // A little irregularity between syllables so it doesn't look like a metronome.
  const accent = 0.82 + 0.18 * Math.sin(local * 5.3 + line.start);
  return 0.15 + 0.8 * wave * accent * Math.max(0, edge);
}
