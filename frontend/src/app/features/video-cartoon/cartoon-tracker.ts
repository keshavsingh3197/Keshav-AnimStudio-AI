/**
 * Video → Cartoon, step 2 on the people tracker (services/people-tracker): a Python service with
 * stronger person detection, pose and face models and a tracker that tells people apart by their
 * looks over the whole video. Optional: when it isn't running, the page analyses in the browser
 * as before.
 *
 * The service returns, per analysed frame and per person, a stable id, the face, the 33 body
 * landmarks and the person's look; {@link framesFromTracker} turns that into the same
 * {@link FaceFrame}s the browser analysis makes, with the service's ids attached, so
 * buildFaceTracks follows the service's people instead of matching faces by position.
 *
 * Network calls are thin wrappers around fetch; the conversion is pure and tested in
 * cartoon-tracker.spec.ts.
 */
import { FaceObservation } from '../live-camera/face-tracker';
import { BodyPose, MotionPoint } from '../live-camera/motion';
import { FaceFrame, TrackedPerson } from './cartoon-track';
import { faceFromBody } from './cartoon-voice';

/** How long the page waits for the tracker to answer /health before using the browser. */
const HEALTH_TIMEOUT_MS = 800;

export interface TrackerFace {
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly h: number;
  readonly roll: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly mouthOpen: number;
  readonly blinkLeft: number;
  readonly blinkRight: number;
}

export interface TrackerPerson {
  readonly id: number;
  readonly score: number;
  /** x1, y1, x2, y2 in 0-1 of the region. */
  readonly box: readonly [number, number, number, number];
  readonly face: TrackerFace | null;
  /** 33 [x, y, visibility], MediaPipe pose order, 0-1 of the region. */
  readonly body: readonly (readonly [number, number, number])[];
  /** Clothes RGB then hair RGB, 0-1; null parts were out of the picture. */
  readonly look: readonly (number | null)[] | null;
}

export interface TrackerResult {
  readonly width: number;
  readonly height: number;
  readonly aspect: number;
  readonly fps: number;
  readonly duration: number;
  readonly frames: readonly { readonly t: number; readonly people: readonly TrackerPerson[] }[];
  readonly stats: { readonly framesAnalysed: number; readonly seconds: number };
}

/** The part of the video to analyse, 0-1 of its width and height. */
export interface TrackerRegion {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface TrackOptions {
  readonly token: string | null;
  readonly region: TrackerRegion;
  readonly fps?: number;
  readonly onProgress?: (share: number) => void;
  readonly signal?: AbortSignal;
}

/** True when the tracker answers at `baseUrl` and has its models loaded. Never throws. */
export async function trackerReady(baseUrl: string | null | undefined, timeoutMs = HEALTH_TIMEOUT_MS): Promise<boolean> {
  if (!baseUrl) return false;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/health`, { signal: abort.signal, cache: 'no-store' });
    if (!res.ok) return false;
    const body = (await res.json()) as { ready?: unknown };
    return body.ready === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Sends the video to the tracker and waits for everyone in it. Rejects with a message fit to show. */
export async function trackVideo(baseUrl: string, file: Blob, opts: TrackOptions): Promise<TrackerResult> {
  const r = opts.region;
  const query = new URLSearchParams({
    fps: String(Math.round(opts.fps ?? 15)),
    x: r.x.toFixed(4), y: r.y.toFixed(4), w: r.w.toFixed(4), h: r.h.toFixed(4),
  });
  const headers: Record<string, string> = { 'Content-Type': videoType(file.type) };
  if (opts.token) headers['Authorization'] = `Bearer ${opts.token}`;

  const res = await fetch(`${baseUrl}/track?${query}`, { method: 'POST', body: file, headers, signal: opts.signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  if (!res.body) throw new Error('The people tracker sent nothing back.');

  let result: TrackerResult | null = null;
  for await (const line of ndjsonLines(res.body)) {
    const msg = parseLine(line);
    if (!msg) continue;
    if (msg.type === 'progress' && typeof msg.share === 'number') opts.onProgress?.(msg.share);
    else if (msg.type === 'error') throw new Error(typeof msg.message === 'string' ? msg.message : 'The people tracker failed.');
    else if (msg.type === 'result') result = msg as unknown as TrackerResult;
  }
  if (!result || !Array.isArray(result.frames)) throw new Error('The people tracker stopped before it finished.');
  return result;
}

/** The browser's content type for the upload, narrowed to the ones the tracker takes. */
function videoType(type: string): string {
  return ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'].includes(type) ? type : 'video/mp4';
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: unknown } };
    if (typeof body.error?.message === 'string') return body.error.message;
  } catch {
    // Not JSON: fall through to the status.
  }
  return `The people tracker answered ${res.status}.`;
}

/** One line of the /track stream. */
interface StreamMessage {
  readonly type?: unknown;
  readonly share?: unknown;
  readonly message?: unknown;
}

function parseLine(line: string): StreamMessage | null {
  try {
    const v: unknown = JSON.parse(line);
    return v && typeof v === 'object' ? (v as StreamMessage) : null;
  } catch {
    return null;
  }
}

async function* ndjsonLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl = buffer.indexOf('\n');
      while (nl >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line) yield line;
        nl = buffer.indexOf('\n');
      }
    }
    const rest = (buffer + decoder.decode()).trim();
    if (rest) yield rest;
  } finally {
    reader.releaseLock();
  }
}

/**
 * The tracker's frames as the browser analysis's frames: `faces` and `bodies` (for the cut-aways
 * and the live view) plus `people`, each with the service's id, so buildFaceTracks keeps them.
 * A person whose face the service couldn't read gets a stand-in face from their body (or box),
 * marked unseen, like the browser does for a side-on person.
 */
export function framesFromTracker(result: TrackerResult): FaceFrame[] {
  const aspect = result.aspect > 0 ? result.aspect : 1;
  return result.frames.map((frame) => {
    const people: TrackedPerson[] = [];
    const faces: FaceObservation[] = [];
    const bodies: BodyPose[] = [];
    for (const p of frame.people) {
      const body = toBody(p.body);
      if (body) bodies.push(body);
      const seen = p.face ? toFace(p.face) : null;
      if (seen) faces.push(seen);
      const face = seen ?? (body ? faceFromBody(body.points, aspect) : null) ?? faceFromBox(p.box, aspect);
      people.push({ id: p.id, face, seenFace: !!seen, body, look: toLook(p.look) });
    }
    return { t: frame.t, faces, bodies, people };
  });
}

function toFace(f: TrackerFace): FaceObservation {
  return {
    cx: f.cx, cy: f.cy, w: f.w, h: f.h, roll: f.roll, yaw: f.yaw, pitch: f.pitch,
    mouthOpen: f.mouthOpen, blinkLeft: f.blinkLeft, blinkRight: f.blinkRight,
    smile: 0, browUp: 0, lookX: 0, lookY: 0,
  };
}

function toBody(points: TrackerPerson['body']): BodyPose | null {
  if (!Array.isArray(points) || points.length !== 33) return null;
  const pts: MotionPoint[] = points.map(([x, y, v]) => ({ x, y, v }));
  return pts.filter((p) => p.v >= 0.5).length >= 4 ? { points: pts } : null;
}

/** A face-sized box at the top of the person's box: the last resort for a person seen from behind. */
function faceFromBox(box: TrackerPerson['box'], aspect: number): FaceObservation {
  const [x1, y1, x2] = box;
  const w = Math.max(0.01, (x2 - x1) * 0.45);
  const h = w * aspect;
  return {
    cx: (x1 + x2) / 2, cy: y1 + h * 0.6, w, h, roll: 0, yaw: 0, pitch: 0,
    mouthOpen: 0, blinkLeft: 0, blinkRight: 0, smile: 0, browUp: 0, lookX: 0, lookY: 0,
  };
}

function toLook(look: TrackerPerson['look']): number[] | null {
  if (!Array.isArray(look) || look.length !== 6) return null;
  return look.map((v) => (typeof v === 'number' ? v : NaN));
}
