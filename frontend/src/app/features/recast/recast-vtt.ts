import { RecastLine } from '../../core/services/recast.service';

/**
 * Writes the recast lines as a WebVTT subtitle file: each cue carries its speaker as a `<v Name>` voice tag and the
 * line's own timing from the source video. Motion Copy reads this file to make the right character speak on time
 * over the same video.
 */

/** A voice tag name: no tag-breaking characters, kept short. */
function voiceName(name: string): string {
  return name.replace(/[<>&\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Unnamed';
}

/** Cue text with WebVTT's reserved characters escaped and no line break or cue arrow inside it. */
function cueText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/-->/g, '->')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** hh:mm:ss.mmm */
export function vttTime(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms % 1000, 3)}`;
}

/**
 * The WebVTT text for `lines`, in time order. Lines with no words or no length are skipped. `nameOf` turns a speaker
 * key into the name written in the file (the character the speaker was cast as).
 */
export function toWebVtt(lines: readonly RecastLine[], nameOf: (speakerKey: string) => string): string {
  const cues = lines
    .filter((l) => l.text.trim() && l.endSeconds > l.startSeconds)
    .slice()
    .sort((a, b) => a.startSeconds - b.startSeconds || a.index - b.index)
    .map((l) => `${vttTime(l.startSeconds)} --> ${vttTime(l.endSeconds)}\n<v ${voiceName(nameOf(l.speaker))}>${cueText(l.text)}`);
  return ['WEBVTT', '', ...cues.map((c) => `${c}\n`)].join('\n');
}

/** A safe download file name from the video's title. */
export function vttFileName(title: string | null | undefined): string {
  const base = (title ?? '').replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '').replace(/\s+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
  return `${base || 'recast'}.vtt`;
}
