/**
 * The movie as a JSON timeline for any other tool (an editor, a renderer, another AI): every scene
 * with its place, camera, music and looks, every line with who says it to whom, how (emotion and
 * action), when (seconds, movie clock and scene clock), and every sound effect, meme and trailer
 * look at its exact time. It is what the live 2D movie plays, so a tool can rebuild the same cut.
 * Each spoken line also carries its mouth shapes (Rhubarb Lip Sync's {start, end, value} cues, on
 * the movie clock), and the file says how the cutout characters are jointed (CUTOUT_RIG).
 * `seconds` then lists every second of the movie on its own: the scene and place, who is talking
 * and what they say, and which sound effects and looks are on in that second, so nothing between
 * the lines is left to guess. Pure. Tested in movie-timeline.spec.ts.
 */
import { NARRATOR, MovieScene } from './story-movie';
import type { TrailerLook } from '../video-cartoon/trailer-fx';
import type { TimedLine } from '../video-cartoon/cartoon-script';
import { MOUTH_SHAPES, MouthCue } from '../video-cartoon/lip-sync';
import { STUNT_LABELS } from '../video-cartoon/cartoon-stunts';

export const TIMELINE_SCHEMA = 'animstudio.movie-timeline/1';

export interface TimelineCastInput {
  readonly name: string;
  readonly role?: string | null;
  readonly look?: string | null;
  readonly voice?: string | null;
}

export interface TimelineInput {
  readonly title: string;
  readonly format: 'Wide' | 'Vertical';
  readonly style: '2d' | '3d';
  readonly letterbox: boolean;
  readonly cast: readonly TimelineCastInput[];
  readonly movie: readonly MovieScene[];
  readonly cameraOf: (scene: number) => string;
  readonly musicOf: (scene: number) => string | null;
  readonly sceneLooks: (scene: number) => readonly TrailerLook[];
  /** A line's mouth shapes on its scene's clock (lip-sync.ts); left out when not given. */
  readonly mouthCuesOf?: (scene: MovieScene, line: TimedLine) => readonly MouthCue[];
  /** The script it came from, kept with the timeline so it can be opened again. */
  readonly script?: string | null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * How the built-in cutout characters are put together, for a tool rebuilding them: parts that
 * pivot at joints, the face parts swapped whole, and the stunt actions a line can ask for.
 */
export const CUTOUT_RIG = {
  parts: ['head', 'neck', 'torso', 'upperArm.L', 'forearm.L', 'hand.L', 'upperArm.R', 'forearm.R', 'hand.R', 'thigh.L', 'calf.L', 'foot.L', 'thigh.R', 'calf.R', 'foot.R'],
  joints: { neck: 'head', shoulder: 'upperArm', elbow: 'forearm', wrist: 'hand', hip: 'thigh', knee: 'calf', ankle: 'foot' },
  swaps: {
    mouth: 'mouthCues on each line (A-H, X)',
    face: ['neutral', 'happy', 'angry', 'sad', 'surprised', 'laugh', 'shock', 'awkward'],
    eyes: ['open', 'blink'],
  },
  actions: Object.keys(STUNT_LABELS),
} as const;

/** What is going on in one second of the movie (from `t` to `t + 1`, on the movie clock). */
export interface TimelineSecond {
  readonly t: number;
  /** The movie clock, m:ss. */
  readonly clock: string;
  readonly scene: number;
  readonly place: string;
  /** Seconds into the scene. */
  readonly sceneTime: number;
  readonly speaking: readonly { speaker: string | null; text: string; emotion: string | null; action: string | null }[];
  readonly soundEffects: readonly { effect: string; at: number; word: string | null }[];
  readonly looks: readonly string[];
  /** A short line saying all of it, for reading the file by eye. */
  readonly note: string;
}

const clockOf = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Every whole second of the movie, with what is said, heard and seen in it. */
export function secondBySecond(movie: readonly MovieScene[]): TimelineSecond[] {
  const last = movie.at(-1);
  if (!last) return [];
  const total = last.start + last.duration;
  const out: TimelineSecond[] = [];
  for (let t = 0; t < total; t++) {
    const s = movie.find((m) => t >= m.start && t < m.start + m.duration) ?? (t < movie[0].start ? movie[0] : last);
    const local = t - s.start;
    const nameOf = (id: number | null | undefined) => (id && id > 0 ? s.stage[id - 1] ?? null : id === 0 ? NARRATOR : null);
    // What each person does comes from the beats when the Action boost cut a long action up (same speaker, words and times).
    const speaking = (s.staged ?? s.timeline).lines
      .filter((l) => l.start < local + 1 && l.end > local)
      .map((l) => ({ speaker: nameOf(l.line.speaker), text: l.line.text, emotion: l.line.emotion || null, action: l.line.gesture || null }));
    const soundEffects = s.fx
      .filter((c) => c.at >= local && c.at < local + 1)
      .map((c) => ({ effect: c.fx as string, at: r2(s.start + c.at), word: c.word ?? null }));
    const looks = [...new Set((s.looks ?? []).filter((c) => c.at < local + 1 && c.until > local).map((c) => c.look as string))];
    // Beats of one line say the same words: they are told once, with the actions in the order they come.
    const told = new Map<string, { speaker: string | null; emotion: string | null; text: string; actions: string[] }>();
    for (const p of speaking) {
      const key = `${p.speaker}|${p.emotion}|${p.text}`;
      const entry = told.get(key) ?? { speaker: p.speaker, emotion: p.emotion, text: p.text, actions: [] };
      if (p.action && !entry.actions.includes(p.action)) entry.actions.push(p.action);
      told.set(key, entry);
    }
    const said = [...told.values()]
      .map((p) => `${p.speaker ?? '?'}${p.emotion ? ` (${p.emotion})` : ''}${p.actions.length > 1 ? ` [${p.actions.join(' → ')}]` : ''}: ${p.text}`).join(' / ');
    const note = [
      `${clockOf(t)} scene ${s.number} · ${s.headline}`,
      said || 'no one speaks',
      soundEffects.length ? `sounds: ${soundEffects.map((f) => f.effect).join(', ')}` : '',
      looks.length ? `looks: ${looks.join(', ')}` : '',
    ].filter(Boolean).join(' — ');
    out.push({ t, clock: clockOf(t), scene: s.number, place: s.headline, sceneTime: r2(local), speaking, soundEffects, looks, note });
  }
  return out;
}

export function movieTimeline(input: TimelineInput): Record<string, unknown> {
  const scenes = input.movie.map((s) => {
    const nameOf = (id: number | null | undefined) => (id && id > 0 ? s.stage[id - 1] ?? null : id === 0 ? NARRATOR : null);
    return {
      number: s.number,
      place: s.headline,
      start: r2(s.start),
      duration: r2(s.duration),
      camera: input.cameraOf(s.number),
      music: input.musicOf(s.number),
      looks: [...input.sceneLooks(s.number)],
      onStage: [...s.stage],
      // The beats the Action boost cut long actions into: the same speaker and words as their line, finer actions.
      ...(s.staged ? { beats: s.staged.lines.filter((l) => l.line.beat).map((l) => ({
        of: l.line.id.replace(/#\d+$/, ''), speaker: nameOf(l.line.speaker), action: l.line.gesture || null,
        start: r2(s.start + l.start), end: r2(s.start + l.end), sceneStart: r2(l.start), sceneEnd: r2(l.end),
      })) } : {}),
      lines: s.timeline.lines.map((l) => ({
        id: l.line.id,
        speaker: nameOf(l.line.speaker),
        to: l.line.to ? nameOf(l.line.to) : null,
        text: l.line.text,
        emotion: l.line.emotion || null,
        action: l.line.gesture || null,
        start: r2(s.start + l.start),
        end: r2(s.start + l.end),
        sceneStart: r2(l.start),
        sceneEnd: r2(l.end),
        ...(input.mouthCuesOf && l.line.speaker > 0
          ? { mouthCues: input.mouthCuesOf(s, l).map((c) => ({ start: r3(s.start + c.start), end: r3(s.start + c.end), value: c.value })) }
          : {}),
      })),
      soundEffects: s.fx.map((c) => ({ effect: c.fx, at: r2(s.start + c.at), sceneAt: r2(c.at), word: c.word })),
      trailerLooks: (s.looks ?? []).map((c) => {
        // A scene with a set length is cut where it ends, so a look still running then ends there.
        const until = Math.min(c.until, s.duration);
        return { look: c.look, from: r2(s.start + c.at), to: r2(s.start + until), sceneFrom: r2(c.at), sceneTo: r2(until), text: c.word };
      }),
    };
  });
  const last = input.movie.at(-1);
  return {
    schema: TIMELINE_SCHEMA,
    title: input.title,
    format: input.format,
    aspect: input.format === 'Vertical' ? '9:16' : '16:9',
    style: input.style,
    letterbox: input.letterbox,
    duration: last ? r2(last.start + last.duration) : 0,
    cast: input.cast.map((c) => ({ name: c.name, role: c.role ?? null, look: c.look ?? null, voice: c.voice ?? null })),
    ...(input.mouthCuesOf ? { mouthShapes: Object.fromEntries(MOUTH_SHAPES.map((m) => [m.id, m.label])), rig: CUTOUT_RIG } : {}),
    scenes,
    seconds: secondBySecond(input.movie),
    ...(input.script ? { script: input.script } : {}),
  };
}
