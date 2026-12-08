/**
 * One speaker at a time. The mouths come from several places (the face model, the AI's speech
 * turns, the sound's loudness), and the sound is loud whenever *anyone* talks, so two characters
 * could talk at once and nobody could tell who says what. In a conversation people take turns:
 * at each moment only the person with the strongest sign of talking keeps their mouth moving.
 *
 * The strongest sign is a mouth the face model saw open (against that person's own resting mouth);
 * a mouth that only follows the sound is weaker. Whoever holds the floor keeps it while they still
 * talk, unless someone else's mouth is clearly more open, so the turn doesn't flick back and forth.
 *
 * Pure: tested in cartoon-speaker.spec.ts.
 */
import { FaceTrack, withTalking } from './cartoon-track';

/** Seconds between the moments compared. */
const STEP = 0.05;
/** The sign of talking for a mouth that only follows the sound. */
const SOUND_ONLY = 0.05;
/** The extra a person holding the floor has over a newcomer. */
const HOLD = 0.08;
/** A pause this short (between words) keeps the floor against someone who only follows the sound. */
const GAP = 0.4;

/** The sample of `track` nearest `t`, or -1 when the track isn't on screen then. */
function sampleAt(track: FaceTrack, t: number): number {
  const s = track.samples;
  if (!s.length || t < s[0].t - STEP || t > s[s.length - 1].t + STEP) return -1;
  let lo = 0, hi = s.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (s[m].t <= t) lo = m;
    else hi = m;
  }
  return Math.abs(s[hi].t - t) < Math.abs(s[lo].t - t) ? hi : lo;
}

/** The person's resting mouth: the low end of how open it is when the face is seen. */
function restMouth(track: FaceTrack): number {
  const seen = track.samples.filter((s) => s.seenFace).map((s) => s.mouthOpen).sort((a, b) => a - b);
  return seen.length ? seen[Math.floor(seen.length * 0.2)] : 0;
}

/**
 * True when the face model's mouth can't be trusted for this person: it reads wide open nearly all
 * the time (a face too small for the lip points, so they land anywhere). Their talking then comes
 * from the sound and who is gesturing, like someone seen side-on.
 */
export function mouthUnreadable(track: FaceTrack): boolean {
  const seen = track.samples.filter((s) => s.seenFace);
  if (seen.length < 5) return false;
  return seen.filter((s) => s.mouthOpen >= 0.95).length > seen.length * 0.5;
}

/** The tracks with their talking trimmed so that at most one person talks at any moment. */
export function oneSpeakerAtATime(tracks: readonly FaceTrack[]): FaceTrack[] {
  if (tracks.length < 2) return [...tracks];
  const rest = tracks.map(restMouth);
  const unreadable = tracks.map(mouthUnreadable);
  const start = Math.min(...tracks.map((t) => t.firstT));
  const end = Math.max(...tracks.map((t) => t.lastT));
  const bins = Math.floor((end - start) / STEP) + 1;
  const winner = new Int16Array(bins).fill(-1);
  let floor = -1, floorT = -Infinity;
  for (let n = 0; n < bins; n++) {
    const t = start + n * STEP;
    let best = -1, bestScore = -Infinity, bestSeen = false;
    tracks.forEach((track, k) => {
      const i = sampleAt(track, t);
      if (i < 0 || !track.talking[i]) return;
      const s = track.samples[i];
      const seen = s.seenFace && !unreadable[k];
      const score = (seen ? Math.max(SOUND_ONLY * 2, s.mouthOpen - rest[k]) : SOUND_ONLY) + (k === floor ? HOLD : 0);
      if (score > bestScore) {
        best = k;
        bestScore = score;
        bestSeen = seen;
      }
    });
    // The speaker only paused between words: someone following the sound waits for them.
    if (best !== floor && floor >= 0 && !bestSeen && t - floorT < GAP) best = -1;
    if (best >= 0) {
      floor = best;
      floorT = t;
    }
    winner[n] = best;
  }
  return tracks.map((track, k) => {
    const talking = track.talking.map((on, i) => {
      const n = Math.min(bins - 1, Math.max(0, Math.round((track.samples[i].t - start) / STEP)));
      return on && winner[n] === k;
    });
    return withTalking(track, talking);
  });
}
