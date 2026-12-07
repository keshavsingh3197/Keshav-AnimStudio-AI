import { buildFaceTracks } from './cartoon-track';
import { TrackerPerson, TrackerResult, framesFromTracker, trackVideo, trackerReady } from './cartoon-tracker';

/** 33 body points standing at x (0-1), all seen. */
function body(x: number): TrackerPerson['body'] {
  return Array.from({ length: 33 }, (_, i) => [x + (i % 2 ? 0.02 : -0.02), 0.3 + i * 0.015, 0.9] as const);
}

function person(id: number, x: number, withFace = true, mouthOpen = 0): TrackerPerson {
  return {
    id,
    score: 0.9,
    box: [x - 0.1, 0.1, x + 0.1, 0.9],
    face: withFace
      ? { cx: x, cy: 0.25, w: 0.08, h: 0.1, roll: 0, yaw: 0, pitch: 0, mouthOpen, blinkLeft: 0, blinkRight: 0 }
      : null,
    body: body(x),
    look: id === 1 ? [0.8, 0.1, 0.1, 0.1, 0.1, 0.1] : [0.1, 0.1, 0.8, 0.9, 0.9, null],
  };
}

/** Two people walking past each other: their positions swap, the service's ids don't. */
function crossing(): TrackerResult {
  const frames = Array.from({ length: 60 }, (_, i) => {
    const k = i / 59;
    return { t: i / 15, people: [person(1, 0.2 + 0.6 * k, true, i % 6 < 3 ? 0.5 : 0), person(2, 0.8 - 0.6 * k, i < 30)] };
  });
  return { width: 1280, height: 720, aspect: 16 / 9, fps: 15, duration: 4, frames, stats: { framesAnalysed: 60, seconds: 2 } };
}

describe('people tracker frames', () => {
  it('turns the service result into frames with its people and ids', () => {
    const frames = framesFromTracker(crossing());
    expect(frames.length).toBe(60);
    expect(frames[0].people?.map((p) => p.id)).toEqual([1, 2]);
    expect(frames[0].faces.length).toBe(2);
    expect(frames[0].bodies?.length).toBe(2);
    // Person 2's face isn't read after the middle: a stand-in, marked unseen.
    const late = frames[45].people!.find((p) => p.id === 2)!;
    expect(late.seenFace).toBe(false);
    expect(frames[45].faces.length).toBe(1);
    // A missing look part becomes NaN, like the browser's own looks.
    expect(Number.isNaN(frames[0].people![1].look![5])).toBe(true);
  });

  it('keeps the service ids through a crossing (no swap)', () => {
    const tracks = buildFaceTracks(framesFromTracker(crossing()), { aspect: 16 / 9 });
    expect(tracks.length).toBe(2);
    const [a, b] = tracks;
    // Track 1 starts on the left and ends on the right; track 2 the other way.
    expect(a.samples[0].cx).toBeLessThan(0.3);
    expect(a.samples[a.samples.length - 1].cx).toBeGreaterThan(0.7);
    expect(b.samples[0].cx).toBeGreaterThan(0.7);
    expect(b.samples[b.samples.length - 1].cx).toBeLessThan(0.3);
    // Person 1 talks (mouth from the service), person 2's unseen face never does.
    expect(a.talking.some((x) => x)).toBe(true);
    expect(b.faceShare).toBeCloseTo(0.5, 1);
    expect(a.samples.every((s) => s.body !== null)).toBe(true);
  });

  it('falls back to a face from the box when the body is not seen', () => {
    const p: TrackerPerson = { ...person(1, 0.5, false), body: body(0.5).map(([x, y]) => [x, y, 0.1] as const) };
    const result: TrackerResult = { ...crossing(), frames: [{ t: 0, people: [p] }] };
    const [frame] = framesFromTracker(result);
    expect(frame.people![0].body).toBeNull();
    expect(frame.people![0].face.cx).toBeCloseTo(0.5, 5);
    expect(frame.people![0].seenFace).toBe(false);
  });
});

describe('people tracker calls', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });

  function streamOf(lines: unknown[]): ReadableStream<Uint8Array> {
    const text = lines.map((l) => JSON.stringify(l)).join('\n') + '\n';
    const bytes = new TextEncoder().encode(text);
    // Split mid-line to check the reader joins chunks.
    return new ReadableStream({
      start(c) {
        c.enqueue(bytes.slice(0, 7));
        c.enqueue(bytes.slice(7));
        c.close();
      },
    });
  }

  it('is not ready when nothing answers', async () => {
    globalThis.fetch = (() => Promise.reject(new TypeError('connection refused'))) as typeof fetch;
    expect(await trackerReady('http://localhost:5190')).toBe(false);
    expect(await trackerReady(null)).toBe(false);
  });

  it('is ready only with its models loaded', async () => {
    globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify({ status: 'ok', ready: false })))) as typeof fetch;
    expect(await trackerReady('http://localhost:5190')).toBe(false);
    globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify({ status: 'ok', ready: true })))) as typeof fetch;
    expect(await trackerReady('http://localhost:5190')).toBe(true);
  });

  it('uploads the video with the token and region, reports progress, returns the result', async () => {
    let seenUrl = '';
    let seenInit: RequestInit | undefined;
    const result = crossing();
    globalThis.fetch = ((url: string, init?: RequestInit) => {
      seenUrl = url;
      seenInit = init;
      return Promise.resolve(new Response(streamOf([{ type: 'progress', share: 0.5 }, { type: 'result', ...result }])));
    }) as typeof fetch;
    const shares: number[] = [];
    const got = await trackVideo('http://localhost:5190', new Blob(['x'], { type: 'video/webm' }), {
      token: 'abc', region: { x: 0.1, y: 0, w: 0.8, h: 1 }, fps: 15, onProgress: (s) => shares.push(s),
    });
    expect(seenUrl).toContain('/track?fps=15&x=0.1000&y=0.0000&w=0.8000&h=1.0000');
    expect((seenInit!.headers as Record<string, string>)['Authorization']).toBe('Bearer abc');
    expect((seenInit!.headers as Record<string, string>)['Content-Type']).toBe('video/webm');
    expect(shares).toEqual([0.5]);
    expect(got.frames.length).toBe(60);
  });

  it('rejects with the service message on an error', async () => {
    globalThis.fetch = (() => Promise.resolve(new Response(
      JSON.stringify({ error: { code: 'unauthorized', message: 'Sign in to use the people tracker.' } }), { status: 401 },
    ))) as typeof fetch;
    await expect(trackVideo('http://x', new Blob(['x']), { token: null, region: { x: 0, y: 0, w: 1, h: 1 } }))
      .rejects.toThrow('Sign in to use the people tracker.');

    globalThis.fetch = (() => Promise.resolve(new Response(streamOf([{ type: 'error', message: 'The video is longer than 180 seconds.' }])))) as typeof fetch;
    await expect(trackVideo('http://x', new Blob(['x']), { token: null, region: { x: 0, y: 0, w: 1, h: 1 } }))
      .rejects.toThrow('The video is longer than 180 seconds.');
  });
});
