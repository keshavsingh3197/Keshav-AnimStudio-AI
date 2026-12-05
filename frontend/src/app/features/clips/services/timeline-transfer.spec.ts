import { Clip } from '../../../core/models/api.models';
import {
  ALL_TRANSFER_LAYERS,
  TransferLayer,
  baseAssetId,
  draftSpanSeconds,
  extractFragment,
  fragmentAssetIds,
  fragmentToDraft,
  includedVideoClips,
  isEmptyFragment,
  withPendingRange,
} from './timeline-transfer';

const clip = (id: string, name: string, seconds: number, extra: Partial<Clip> = {}): Clip =>
  ({ id, name, durationSeconds: seconds, fileSizeBytes: 1, hasAudio: true, ...extra }) as Clip;

/**
 * V1: A (0-4 s, trimmed 1-5 in its file), B (4-10 s); an excluded clip and an audio file
 * that never play. Text 2-6 s, an overlay 8-12 s, a voice line 1-4 s and a song from 0 s.
 */
function draft() {
  return {
    rows: [
      { included: true, clip: clip('A', 'a.mp4', 4, { assetId: 'assetA', trimStartSeconds: 1, trimEndSeconds: 5 }) },
      { included: true, clip: clip('B', 'b.mp4', 6, { assetId: 'assetB' }) },
      { included: false, clip: clip('C', 'c.mp4', 3, { assetId: 'assetC' }) },
      { included: true, clip: clip('S', 'song.mp3', 30, { assetId: 'assetS' }) },
    ],
    timelineItems: [
      { id: 'text_1', type: 'text', trackId: 'TXT1', startTime: 2, duration: 4, text: 'Title' },
      { id: 'ov_1', type: 'video', trackId: 'V2', src: 'assetO', startTime: 8, duration: 4 },
    ],
    musicTracks: [
      { key: 'vo_1', assetId: 'voice', startSeconds: 1, volume: 1, trimStartSeconds: null, trimEndSeconds: 3 },
      { key: 'music_1', assetId: 'song', startSeconds: 0, volume: 0.5, trimStartSeconds: null, trimEndSeconds: null },
    ],
    clipColors: { A: { brightness: 0.1 }, B: { brightness: -0.1 }, C: { brightness: 1 } },
    junctionOverrides: [['A:B', { type: 'fade', durationSeconds: 0.5 }]],
  };
}

const songLength = () => 20;
const only = (...layers: TransferLayer[]) => new Set<TransferLayer>(layers);

describe('baseAssetId', () => {
  it('prefers the clip\'s own asset id', () => {
    expect(baseAssetId({ id: 'x_part_1', assetId: 'asset1' })).toBe('asset1');
  });

  it('strips the suffix a split or duplicate adds', () => {
    const mongoId = '0123456789abcdef01234567';
    expect(baseAssetId({ id: `${mongoId}_part_imp1_0` })).toBe(mongoId);
    expect(baseAssetId({ id: 'clip_dup2' })).toBe('clip');
    expect(baseAssetId({ id: 'clip_copy' })).toBe('clip');
    expect(baseAssetId({ id: 'clip' })).toBe('clip');
  });
});

describe('reading a draft', () => {
  it('plays only the included video clips, in order', () => {
    expect(includedVideoClips(draft()).map((c) => c.id)).toEqual(['A', 'B']);
    expect(includedVideoClips(null)).toEqual([]);
    expect(includedVideoClips({ rows: 'not an array' })).toEqual([]);
  });

  it('measures to the last thing placed, using the file length for an untrimmed song', () => {
    expect(draftSpanSeconds(draft(), songLength)).toBe(20);
    // Without the length the song counts as the timeline's 10 s stand-in; the overlay ends at 12.
    expect(draftSpanSeconds(draft())).toBe(12);
  });
});

describe('extractFragment', () => {
  it('takes 3-9 s of every layer, trimmed and moved to start at 0', () => {
    const f = extractFragment(draft(), { layers: ALL_TRANSFER_LAYERS, range: { start: 3, end: 9 }, audioLength: songLength });

    const [a, b] = f.rows.map((r) => r.clip);
    expect(f.rows).toHaveLength(2);
    expect(a.id.startsWith('assetA_part_imp')).toBe(true);
    expect([a.trimStartSeconds, a.trimEndSeconds, a.durationSeconds]).toEqual([4, 5, 1]);
    expect([b.trimStartSeconds, b.trimEndSeconds, b.durationSeconds]).toEqual([0, 5, 5]);
    expect(f.videoSeconds).toBe(6);

    // The clips' own effects follow them under their new ids; the excluded clip's do not.
    expect(Object.keys(f.clipColors).sort()).toEqual([a.id, b.id].sort());
    expect(f.junctionOverrides).toEqual([[`${a.id}:${b.id}`, { type: 'fade', durationSeconds: 0.5 }]]);

    const text = f.items.find((it) => it.type === 'text')!;
    expect([text.startTime, text.duration, text.trimStartSeconds]).toEqual([0, 3, 1]);
    const overlay = f.items.find((it) => it.type === 'video')!;
    expect([overlay.startTime, overlay.duration, overlay.trimStartSeconds]).toEqual([5, 1, undefined]);

    const voice = f.musicTracks.find((t) => t.key.startsWith('vo_imp'))!;
    expect([voice.startSeconds, voice.trimStartSeconds, voice.trimEndSeconds]).toEqual([0, 2, 3]);
    const song = f.musicTracks.find((t) => t.key.startsWith('music_imp'))!;
    expect([song.startSeconds, song.trimStartSeconds, song.trimEndSeconds]).toEqual([0, 3, 9]);

    expect(f.spanSeconds).toBe(6);
  });

  it('takes only the layers asked for', () => {
    const f = extractFragment(draft(), { layers: only('text'), range: null });

    expect(f.rows).toEqual([]);
    expect(f.musicTracks).toEqual([]);
    expect(f.items.map((it) => it.type)).toEqual(['text']);
  });

  it('leaves out clip effects unless asked, even with the clips', () => {
    const f = extractFragment(draft(), { layers: only('video'), range: null });

    expect(f.rows).toHaveLength(2);
    expect(f.clipColors).toEqual({});
    expect(f.junctionOverrides).toEqual([]);
  });

  it('maps every file into the destination project and drops what has no copy there', () => {
    const f = extractFragment(draft(), {
      layers: ALL_TRANSFER_LAYERS,
      range: null,
      audioLength: songLength,
      assetMap: (id) => (id === 'assetO' ? null : `new-${id}`),
    });

    expect(f.items.some((it) => it.type === 'video')).toBe(false);
    expect(fragmentAssetIds(f).sort()).toEqual(['new-assetA', 'new-assetB', 'new-song', 'new-voice']);
  });

  it('is empty for an empty or backwards range', () => {
    const f = extractFragment(draft(), { layers: ALL_TRANSFER_LAYERS, range: { start: 5, end: 5 } });
    expect(isEmptyFragment(f)).toBe(true);
    expect(isEmptyFragment(extractFragment(draft(), { layers: ALL_TRANSFER_LAYERS, range: { start: 6, end: 2 } }))).toBe(true);
  });
});

describe('fragmentToDraft', () => {
  it('replaces the timeline but keeps the project-wide settings', () => {
    const f = extractFragment(draft(), { layers: ALL_TRANSFER_LAYERS, range: null, audioLength: songLength });
    const result = fragmentToDraft(f, { defaultTransition: 'fade', rows: ['old'], musicAssetId: 'old-song' });

    expect(result['defaultTransition']).toBe('fade');
    expect(result['rows']).toBe(f.rows);
    expect(result['musicAssetId']).toBe('');
    expect(result['junctions']).toEqual(Object.fromEntries(f.junctionOverrides));
  });
});

describe('withPendingRange', () => {
  it('nests a range inside the pending one it was made from', () => {
    expect(withPendingRange(null, null)).toBeNull();
    expect(withPendingRange({ start: 1, end: 3 }, null)).toEqual({ start: 1, end: 3 });
    expect(withPendingRange(null, { start: 10, end: 12 })).toEqual({ start: 10, end: 12 });
    expect(withPendingRange({ start: 1, end: 3 }, { start: 10, end: 12 })).toEqual({ start: 11, end: 12 });
  });
});
