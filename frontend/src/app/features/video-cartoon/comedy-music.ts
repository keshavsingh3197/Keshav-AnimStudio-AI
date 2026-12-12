/**
 * Background music for a comedy, made in the browser (Web Audio): a short loop per mood, played
 * low under the lines. A script asks for it with `[MUSIC]: comedy` for the whole movie, or
 * `music=chase` in a scene; the Edit step can change it per scene.
 *
 * `musicFromWord` is pure and tested in comedy-fx.spec.ts.
 */

export type MusicKind = 'comedy' | 'sneaky' | 'chase' | 'sad' | 'happy' | 'tense' | 'epic';

export const MUSIC_KINDS: readonly { id: MusicKind; label: string; icon: string }[] = [
  { id: 'comedy', label: 'Bouncy comedy', icon: '🤡' },
  { id: 'sneaky', label: 'Sneaky / detective', icon: '🕵️' },
  { id: 'chase', label: 'Chase / panic', icon: '🏃' },
  { id: 'tense', label: 'Tense / suspense', icon: '😬' },
  { id: 'sad', label: 'Sad (fake drama)', icon: '😢' },
  { id: 'happy', label: 'Happy ending', icon: '🎉' },
  { id: 'epic', label: 'Epic mass-hero (dhol + brass)', icon: '🥁' },
];

/** The music a word asks for: a kind, 'none' for silence, or null when the word names none. */
export function musicFromWord(word: string | null | undefined): MusicKind | 'none' | null {
  const w = (word ?? '').trim().toLowerCase();
  if (!w) return null;
  if (/^(none|off|no|silence|बंद)$/.test(w)) return 'none';
  if (/epic|mass|hero|trailer|dhol|swag|entry|ढोल/.test(w)) return 'epic';
  if (/sneak|detective|mystery|spy|jasoos|जासूस/.test(w)) return 'sneaky';
  if (/chase|panic|run|fast|action|bhaag|भाग/.test(w)) return 'chase';
  if (/tense|suspense|danger|scary|horror|dar|डर/.test(w)) return 'tense';
  if (/sad|cry|drama|emotional|dukh|दुख/.test(w)) return 'sad';
  if (/happy|ending|celebrat|party|win|khush|खुश/.test(w)) return 'happy';
  if (/comedy|funny|fun|bouncy|silly|masti|मस्ती|कॉमेडी/.test(w)) return 'comedy';
  return null;
}

interface Pattern {
  readonly bpm: number;
  /** The root, Hz. */
  readonly root: number;
  readonly minor: boolean;
  /** Each bar's chord, as scale steps from the root. */
  readonly chords: readonly number[];
  readonly bass: 'oompah' | 'walk' | 'eighths' | 'whole' | 'pulse' | 'dhol';
  /** Scale steps per eighth note (null: a rest), over all the bars. */
  readonly melody: readonly (number | null)[];
  readonly lead: OscillatorType;
  readonly leadGain: number;
  /** Staccato: notes as a share of an eighth. */
  readonly short: number;
  readonly hats: boolean;
}

const _ = null;
const PATTERNS: Record<MusicKind, Pattern> = {
  comedy: {
    bpm: 132, root: 130.81, minor: false, chords: [0, 3, 4, 0], bass: 'oompah', lead: 'square', leadGain: 0.07, short: 0.45, hats: true,
    melody: [7, _, 9, 7, 4, _, 2, _, 3, _, 5, 3, 1, _, _, _, 4, _, 6, 4, 2, _, 7, 6, 4, 2, 0, _, 7, _, _, _],
  },
  sneaky: {
    bpm: 100, root: 110, minor: true, chords: [0, 0, 3, 4], bass: 'walk', lead: 'triangle', leadGain: 0.12, short: 0.35, hats: false,
    melody: [_, 4, _, 4, _, 5, 4, _, _, 2, _, 2, _, 3, 2, _, _, 4, _, 4, _, 6, 5, _, 4, _, 3, _, 1, _, _, _],
  },
  chase: {
    bpm: 168, root: 146.83, minor: true, chords: [0, 0, 5, 4], bass: 'eighths', lead: 'sawtooth', leadGain: 0.05, short: 0.7, hats: true,
    melody: [7, 6, 7, 4, 7, 6, 7, 3, 7, 6, 7, 4, 8, 7, 6, 4, 5, 4, 5, 2, 5, 4, 5, 1, 4, 3, 4, 2, 6, 5, 4, 3],
  },
  tense: {
    bpm: 90, root: 82.41, minor: true, chords: [0, 0, 1, 0], bass: 'pulse', lead: 'sine', leadGain: 0.06, short: 1.8, hats: false,
    melody: [_, _, _, _, 7, _, _, _, _, _, _, _, 8, _, _, _, _, _, _, _, 7, _, _, _, _, _, 8, _, 9, _, _, _],
  },
  sad: {
    bpm: 66, root: 110, minor: true, chords: [0, 5, 3, 4], bass: 'whole', lead: 'triangle', leadGain: 0.1, short: 1.9, hats: false,
    melody: [4, _, 3, _, 2, _, _, _, 5, _, 4, _, 2, _, _, _, 2, _, 3, _, 4, _, 2, _, 1, _, _, _, 0, _, _, _],
  },
  happy: {
    bpm: 120, root: 146.83, minor: false, chords: [0, 4, 5, 3], bass: 'oompah', lead: 'sine', leadGain: 0.12, short: 0.8, hats: true,
    melody: [4, 5, 7, _, 7, _, 9, 7, 6, 7, 8, _, 8, _, 6, _, 5, 6, 7, _, 9, 8, 7, 5, 4, _, 5, _, 7, _, _, _],
  },
  epic: {
    bpm: 104, root: 98, minor: true, chords: [0, 5, 6, 4], bass: 'dhol', lead: 'sawtooth', leadGain: 0.07, short: 0.9, hats: false,
    melody: [7, _, 7, 8, 9, _, 7, _, 11, _, 10, 9, 8, _, _, _, 7, _, 7, 8, 9, _, 11, _, 12, _, 11, 9, 11, _, _, _],
  },
};

/** A dhol / tom hit: a drum whose pitch falls fast, the thump of a mass-hero entry. */
function drum(ctx: OfflineAudioContext, out: AudioNode, at: number, from: number, to: number, peak: number): void {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + 0.22);
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + 0.4);
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

/** Hz of a scale step from the root (steps past 7 go up an octave). */
function stepHz(p: Pattern, step: number): number {
  const scale = p.minor ? MINOR : MAJOR;
  const oct = Math.floor(step / 7);
  const semis = scale[((step % 7) + 7) % 7] + 12 * oct;
  return p.root * Math.pow(2, semis / 12);
}

function note(ctx: OfflineAudioContext, out: AudioNode, wave: OscillatorType, hz: number, at: number, dur: number, peak: number): void {
  const o = ctx.createOscillator();
  o.type = wave;
  o.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.01);
  g.gain.setValueAtTime(peak, at + Math.max(0.01, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

function hat(ctx: OfflineAudioContext, out: AudioNode, at: number, noise: AudioBuffer): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  src.stop(at + 0.06);
}

/** A seamless loop of one mood's music, four bars long. */
export async function renderMusic(kind: MusicKind, sampleRate = 44100): Promise<AudioBuffer> {
  const p = PATTERNS[kind];
  const beat = 60 / p.bpm;
  const bars = p.chords.length;
  const length = bars * 4 * beat;
  const ctx = new OfflineAudioContext(1, Math.ceil(sampleRate * length), sampleRate);
  const out = ctx.createGain();
  out.gain.value = 0.8;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3500;
  out.connect(lp).connect(ctx.destination);
  const noise = ctx.createBuffer(1, Math.ceil(sampleRate * 0.06), sampleRate);
  const d = noise.getChannelData(0);
  let s = 99;
  for (let i = 0; i < d.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = s / 2147483648 - 1;
  }

  p.chords.forEach((chord, bar) => {
    const t = bar * 4 * beat;
    const root = stepHz(p, chord) / 2;
    const fifth = stepHz(p, chord + 4) / 2;
    const triad = [chord, chord + 2, chord + 4].map((x) => stepHz(p, x));
    switch (p.bass) {
      case 'oompah':
        // Oom on beats 1 and 3, pah (a short chord) on 2 and 4.
        note(ctx, out, 'triangle', root, t, beat * 0.8, 0.35);
        note(ctx, out, 'triangle', fifth, t + 2 * beat, beat * 0.8, 0.3);
        for (const b of [1, 3]) for (const hz of triad) note(ctx, out, 'square', hz, t + b * beat, beat * 0.25, 0.03);
        break;
      case 'walk':
        for (let b = 0; b < 4; b++) note(ctx, out, 'triangle', stepHz(p, chord + [0, 2, 4, 3][b]) / 2, t + b * beat, beat * 0.45, 0.35);
        break;
      case 'eighths':
        for (let e = 0; e < 8; e++) note(ctx, out, 'sawtooth', root, t + e * beat / 2, beat * 0.35, 0.12);
        break;
      case 'whole':
        note(ctx, out, 'sine', root, t, beat * 3.9, 0.3);
        for (const hz of triad) note(ctx, out, 'triangle', hz, t, beat * 3.9, 0.04);
        break;
      case 'pulse':
        // A heartbeat over a low drone.
        note(ctx, out, 'sine', root / 2, t, beat * 4, 0.25);
        for (let b = 0; b < 4; b++) {
          note(ctx, out, 'sine', 55, t + b * beat, 0.12, 0.5);
          note(ctx, out, 'sine', 50, t + b * beat + 0.18, 0.12, 0.35);
        }
        break;
      case 'dhol':
        // Dha (deep) and tin (high) in a bhangra-like bounce, under a held brass chord with a stab on beat 1.
        for (const [b, deep] of [[0, true], [0.75, false], [1.5, true], [2, true], [2.75, false], [3.25, false], [3.5, true]] as const) {
          drum(ctx, out, t + b * beat, deep ? 140 : 320, deep ? 48 : 160, deep ? 0.55 : 0.28);
        }
        note(ctx, out, 'sawtooth', root, t, beat * 3.9, 0.08);
        for (const hz of triad) note(ctx, out, 'sawtooth', hz, t, beat * 0.5, 0.05);
        break;
    }
    if (p.hats) for (let e = 1; e < 8; e += 2) hat(ctx, out, t + e * beat / 2, noise);
  });
  p.melody.forEach((step, i) => {
    if (step === null) return;
    note(ctx, out, p.lead, stepHz(p, step) * 2, (i * beat) / 2, (beat / 2) * p.short, p.leadGain);
  });
  return ctx.startRendering();
}
