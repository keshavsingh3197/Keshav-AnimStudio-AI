import {
  CHUNK_FIELDS, MAX_UPLOAD_BYTES, OUTRO_FIELDS, QR_MIN_SIDE, WATERMARK_FIELDS, blankOutroDraft,
  blankWatermarkDraft, chunkPlan, checkQrSize, checkUpload, clamp, contrastRatio, diffDrafts,
  effectiveInsetPct, endCardLayout, fitSizeU, formatDuration, luminance, markContrast,
  nearestPosition, normalizeHex, outroBodyFromDraft, outroDraftFromBody, parsePrefs, parseRgb,
  scriptLang, secondsToFrames, stepPosition, suggestBackplate, summarizeChanges, textMarkContrast,
  trimNumber, uiZones, validateChunkSeconds, validateImageSeconds, watermarkBodyFromDraft,
  watermarkDraftFromBody, DEFAULT_PREFS,
} from './branding.logic';

describe('normalizeHex', () => {
  it('expands short hex and lower-cases, with or without the hash', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('A1B2C3')).toBe('#a1b2c3');
    expect(normalizeHex('  #FfFfFf ')).toBe('#ffffff');
  });

  it('refuses anything that is not a 3 or 6 digit hex colour', () => {
    for (const bad of ['', null, undefined, '#abcd', '#12345', '#gggggg', 'red', 'rgb(0,0,0)', '#fff;x', 'url(javascript:1)']) {
      expect(normalizeHex(bad)).toBeNull();
    }
  });
});

describe('colour maths', () => {
  it('parses hex into rgb channels', () => {
    expect(parseRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(parseRgb('nope')).toBeNull();
  });

  it('computes WCAG luminance at the extremes', () => {
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 6);
  });

  it('gives 21:1 for black on white and 1:1 for identical colours, in either order', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 6);
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 6);
    expect(contrastRatio([90, 90, 90], [90, 90, 90])).toBe(1);
  });

  it('matches the published ratio for #777777 on white (about 4.48)', () => {
    expect(contrastRatio([0x77, 0x77, 0x77], [255, 255, 255])).toBeCloseTo(4.48, 2);
  });
});

describe('text mark contrast', () => {
  it('is 21 for opaque white text on a fully black plate', () => {
    expect(markContrast('#ffffff', 1, 1, 232)).toBeCloseTo(21, 6);
  });

  it('is poor for faint white text with no plate on a bright scene', () => {
    expect(markContrast('#ffffff', 0.5, 0, 232)).toBeLessThan(1.5);
  });

  it('falls back to white ink when the colour cannot be parsed', () => {
    expect(markContrast('garbage', 1, 0.5, 100)).toBeCloseTo(markContrast('#ffffff', 1, 0.5, 100), 9);
  });

  it('reports the worst of the three backdrops and a verdict', () => {
    const good = textMarkContrast('#ffffff', 1, 1);
    expect(good.verdict).toBe('good');
    expect(good.worst).toBe(Math.min(good.dark, good.mid, good.bright));
    expect(textMarkContrast('#ffffff', 0.3, 0).verdict).toBe('poor');
  });

  it('suggests the lightest plate in 5% steps that reaches 3:1 on every backdrop', () => {
    const suggestion = suggestBackplate('#ffffff', 1);
    expect(suggestion).not.toBeNull();
    expect(Math.round(suggestion! * 100) % 5).toBe(0);
    expect(textMarkContrast('#ffffff', 1, suggestion!).worst).toBeGreaterThanOrEqual(3);
    if (suggestion! > 0) {
      expect(textMarkContrast('#ffffff', 1, suggestion! - 0.05).worst).toBeLessThan(3);
    }
  });

  it('suggests nothing when no plate can help (black text on a black plate)', () => {
    expect(suggestBackplate('#000000', 1)).toBeNull();
  });
});

describe('numbers and text', () => {
  it('clamps into the range', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });

  it('trims trailing zeros', () => {
    expect(trimNumber(5.5)).toBe('5.5');
    expect(trimNumber(4)).toBe('4');
    expect(trimNumber(0.04, 2)).toBe('0.04');
  });

  it('formats durations as seconds, minutes and hours', () => {
    expect(formatDuration(45)).toBe('45 s');
    expect(formatDuration(90)).toBe('1 min 30 s');
    expect(formatDuration(600)).toBe('10 min');
    expect(formatDuration(3900)).toBe('1 h 5 min');
    expect(formatDuration(Number.NaN)).toBe('-');
    expect(formatDuration(-5)).toBe('0 s');
  });

  it('rounds before splitting, so a remainder never reads 60', () => {
    expect(formatDuration(119.6)).toBe('2 min');
    expect(formatDuration(3599.6)).toBe('1 h');
    expect(formatDuration(7199)).toBe('2 h');
    expect(formatDuration(3629)).toBe('1 h');
    expect(formatDuration(3631)).toBe('1 h 1 min');
  });

  it('names the script of Indian-language text and ignores plain Latin', () => {
    expect(scriptLang('\u0928\u092E\u0938\u094D\u0924\u0947')).toBe('hi');
    expect(scriptLang('\u0BB5\u0BA3\u0B95\u0BCD\u0B95\u0BAE\u0BCD')).toBe('ta');
    expect(scriptLang('hello')).toBeNull();
    expect(scriptLang(null)).toBeNull();
  });

  it('converts seconds to frames at 30 fps, capped at 120', () => {
    expect(secondsToFrames(0.5)).toBe(15);
    expect(secondsToFrames(10)).toBe(120);
    expect(secondsToFrames(-2)).toBe(0);
  });
});

describe('watermark draft conversion', () => {
  it('falls back to the blank draft with defaults when there is no body', () => {
    const blank = blankWatermarkDraft();
    expect(blank.kind).toBe('None');
    expect(watermarkDraftFromBody(null)).toEqual(blank);
    expect(watermarkDraftFromBody(undefined)).toEqual(blank);
  });

  it('turns API fractions into percentages and rounds float noise away', () => {
    const draft = watermarkDraftFromBody({
      kind: 'Text', text: 'Acme', logoAssetId: null, position: 'BottomLeft', opacity: 0.5,
      heightFraction: 0.055, marginFraction: 0.07, colorHex: '#00ff00', backplateOpacity: 0.2,
    } as never);
    expect(draft.height).toBe(5.5);
    expect(draft.margin).toBe(7);
    expect(draft.position).toBe('BottomLeft');
    expect(draft.logoAssetId).toBe('');
  });

  it('sends trimmed text, null for empties, and fractions back to the API', () => {
    const body = watermarkBodyFromDraft({ ...blankWatermarkDraft(), kind: 'Text', text: '  Acme  ', height: 5.5, margin: 4 });
    expect(body.text).toBe('Acme');
    expect(body.logoAssetId).toBeNull();
    expect(body.heightFraction).toBeCloseTo(0.055, 9);
    expect(body.marginFraction).toBeCloseTo(0.04, 9);
    expect(watermarkBodyFromDraft({ ...blankWatermarkDraft(), text: '   ' }).text).toBeNull();
  });
});

describe('outro draft conversion', () => {
  it('uses the blank draft when there is no body', () => {
    expect(outroDraftFromBody(null)).toEqual(blankOutroDraft());
  });

  it('keeps a zero-frame transition but replaces a zero duration with the default', () => {
    const draft = outroDraftFromBody({ kind: 'Card', durationSeconds: 0, transitionDurationFrames: 0 } as never);
    expect(draft.transitionDurationFrames).toBe(0);
    expect(draft.durationSeconds).toBe(4);
    expect(draft.backgroundHex).toBe('#101828');
    expect(draft.animation).toBe('Rise');
  });

  it('sends null for blank ids and text, trimming what is left', () => {
    const body = outroBodyFromDraft({ ...blankOutroDraft(), headline: '  Hi  ', subtext: '   ', assetId: '' });
    expect(body.headline).toBe('Hi');
    expect(body.subtext).toBeNull();
    expect(body.assetId).toBeNull();
    expect(body.qrAssetId).toBeNull();
  });
});

describe('change detection', () => {
  it('reports nothing for identical drafts', () => {
    const d = blankWatermarkDraft();
    expect(diffDrafts(WATERMARK_FIELDS, d, { ...d })).toEqual([]);
  });

  it('ignores fields that do not matter for the draft (text colour on a logo mark)', () => {
    const from = { ...blankWatermarkDraft(), kind: 'Logo' as const, logoAssetId: 'a' };
    const to = { ...from, color: '#000000', text: 'ignored' };
    expect(diffDrafts(WATERMARK_FIELDS, from, to)).toEqual([]);
  });

  it('treats case in colour and surrounding spaces in text as unchanged', () => {
    const from = { ...blankWatermarkDraft(), kind: 'Text' as const, text: 'Acme', color: '#ABCDEF' };
    const to = { ...from, text: ' Acme ', color: '#abcdef' };
    expect(diffDrafts(WATERMARK_FIELDS, from, to)).toEqual([]);
  });

  it('describes a change with readable from and to values', () => {
    const from = { ...blankWatermarkDraft(), kind: 'Logo' as const, logoAssetId: 'a', opacity: 0.8 };
    const to = { ...from, opacity: 0.5 };
    expect(diffDrafts(WATERMARK_FIELDS, from, to)).toEqual([
      { key: 'opacity', label: 'Opacity', from: '80%', to: '50%' },
    ]);
  });

  it('shows a dash on the side where a field stops being relevant', () => {
    const from = { ...blankWatermarkDraft(), kind: 'Text' as const, text: 'Acme' };
    const to = { ...from, kind: 'Logo' as const, text: '' };
    const text = diffDrafts(WATERMARK_FIELDS, from, to).find((c) => c.key === 'text');
    expect(text).toEqual({ key: 'text', label: 'Text', from: 'Acme', to: '-' });
  });

  it('collapses a card transition to fade-in versus hard cut', () => {
    const from = { ...blankOutroDraft(), kind: 'Card' as const, transition: 'Fade' };
    const dissolve = { ...from, transition: 'Dissolve' };
    expect(diffDrafts(OUTRO_FIELDS, from, dissolve).some((c) => c.key === 'transition')).toBe(false);
    const cut = { ...from, transition: 'None' };
    const change = diffDrafts(OUTRO_FIELDS, from, cut).find((c) => c.key === 'transition');
    expect(change).toMatchObject({ from: 'Fade in', to: 'Hard cut' });
  });

  it('diffs chunk settings using readable durations', () => {
    expect(diffDrafts(CHUNK_FIELDS, { chunkSeconds: 60, imageSeconds: 5 }, { chunkSeconds: 90, imageSeconds: 5 }))
      .toEqual([{ key: 'chunkSeconds', label: 'Clip length', from: '1 min', to: '1 min 30 s' }]);
  });

  it('summarises long change lists with a remainder count', () => {
    const labels = ['A', 'B', 'C', 'D', 'E'].map((label) => ({ label }));
    expect(summarizeChanges(labels.slice(0, 2))).toBe('A, B');
    expect(summarizeChanges(labels)).toBe('A, B, C +2 more');
  });
});

describe('watermark position', () => {
  it('snaps a pointer to thirds across and halves down', () => {
    expect(nearestPosition(0.1, 0.1)).toBe('TopLeft');
    expect(nearestPosition(0.5, 0.49)).toBe('TopCenter');
    expect(nearestPosition(0.9, 0.5)).toBe('BottomRight');
  });

  it('steps with the arrow keys and stops at the edges', () => {
    expect(stepPosition('TopLeft', 'right')).toBe('TopCenter');
    expect(stepPosition('TopLeft', 'left')).toBe('TopLeft');
    expect(stepPosition('BottomRight', 'right')).toBe('BottomRight');
    expect(stepPosition('TopCenter', 'down')).toBe('BottomCenter');
    expect(stepPosition('BottomCenter', 'up')).toBe('TopCenter');
  });

  it('raises the inset to the mobile safe margin only on an upright canvas', () => {
    expect(effectiveInsetPct(1, 1920, 1080)).toBe(1);
    // 1080 wide: safe margin is 54 px of 1920 high = 2.8125 %
    expect(effectiveInsetPct(1, 1080, 1920)).toBeCloseTo(2.8125, 6);
    expect(effectiveInsetPct(10, 1080, 1920)).toBe(10);
    expect(effectiveInsetPct(-5, 1920, 1080)).toBe(0);
  });

  it('picks UI zones by aspect ratio', () => {
    expect(uiZones({ label: '9:16', width: 1080, height: 1920 }).right).not.toBeNull();
    expect(uiZones({ label: '4:5', width: 1080, height: 1350 })).toEqual({ top: 0, bottom: 14, right: null });
    expect(uiZones({ label: '1:1', width: 1080, height: 1080 }).bottom).toBe(12);
    expect(uiZones({ label: '16:9', width: 1920, height: 1080 }).bottom).toBe(10);
  });
});

describe('chunk planning and validation', () => {
  it('splits evenly when the length divides the total', () => {
    expect(chunkPlan(300, 60)).toEqual({ count: 5, fullClips: 5, lastSeconds: 60, tailIsShort: false });
  });

  it('keeps the remainder as a shorter final clip and flags a tiny tail', () => {
    expect(chunkPlan(140, 60)).toEqual({ count: 3, fullClips: 2, lastSeconds: 20, tailIsShort: false });
    expect(chunkPlan(121, 60)?.tailIsShort).toBe(true);
  });

  it('makes one clip when the video is shorter than the chunk', () => {
    expect(chunkPlan(20, 60)).toMatchObject({ count: 1, fullClips: 0, lastSeconds: 20, tailIsShort: false });
  });

  it('refuses nonsense input', () => {
    expect(chunkPlan(0, 60)).toBeNull();
    expect(chunkPlan(60, 0)).toBeNull();
    expect(chunkPlan(Number.NaN, 60)).toBeNull();
    expect(chunkPlan(60, Infinity)).toBeNull();
  });

  it('validates clip length against the server limits', () => {
    expect(validateChunkSeconds(10)).toBeNull();
    expect(validateChunkSeconds(1)).toBeNull();
    expect(validateChunkSeconds(600)).toBeNull();
    expect(validateChunkSeconds(0.9)).toContain('between 1 and 600');
    expect(validateChunkSeconds(601)).toContain('between 1 and 600');
    expect(validateChunkSeconds(Number.NaN)).toContain('Enter');
  });

  it('validates image duration against the server limits', () => {
    expect(validateImageSeconds(0.5)).toBeNull();
    expect(validateImageSeconds(120)).toBeNull();
    expect(validateImageSeconds(0.4)).toContain('between 0.5 and 120');
    expect(validateImageSeconds(Infinity)).toContain('Enter');
  });
});

describe('checkUpload', () => {
  const file = (name: string, type: string, size = 1000) => ({ name, type, size });

  it('accepts a normal image and, for the wider kind, a video', () => {
    expect(checkUpload(file('logo.PNG', 'image/png'), 'image')).toBeNull();
    expect(checkUpload(file('clip.mp4', 'video/mp4'), 'video-or-image')).toBeNull();
    expect(checkUpload(file('clip.mov', 'video/quicktime'), 'video-or-image')).toBeNull();
  });

  it('refuses empty and oversized files', () => {
    expect(checkUpload(file('a.png', 'image/png', 0), 'image')).toContain('is empty');
    expect(checkUpload(file('a.png', 'image/png', MAX_UPLOAD_BYTES + 1), 'image')).toContain('limit is 25 MB');
    expect(checkUpload(file('a.png', 'image/png', MAX_UPLOAD_BYTES), 'image')).toBeNull();
  });

  it('refuses a video where only images are allowed', () => {
    expect(checkUpload(file('clip.mp4', 'video/mp4'), 'image')).toContain('not a PNG, JPG or WEBP');
  });

  it('refuses scripts, svg and extensionless names', () => {
    for (const name of ['x.svg', 'x.html', 'x.exe', 'x.png.exe', 'noextension']) {
      expect(checkUpload(file(name, ''), 'video-or-image')).not.toBeNull();
    }
  });

  it('refuses a file whose declared type contradicts its extension', () => {
    expect(checkUpload(file('a.png', 'text/html'), 'image')).not.toBeNull();
  });

  it('allows an empty declared type when the extension is fine', () => {
    expect(checkUpload(file('a.webp', ''), 'image')).toBeNull();
  });
});

describe('checkQrSize', () => {
  it('warns when the image is too small, not square, and passes a good one', () => {
    expect(checkQrSize(QR_MIN_SIDE - 1, QR_MIN_SIDE - 1).tone).toBe('warn');
    expect(checkQrSize(400, 200).text).toContain('not square');
    expect(checkQrSize(400, 380)).toEqual({ tone: 'ok', text: '400\u00d7380 px, square.' });
  });
});

describe('end card layout', () => {
  const card = { headline: 'Headline', headlineSecondary: '', subtext: '', subtextSecondary: '' };

  it('shrinks long lines to fit but never below the floor', () => {
    expect(fitSizeU('Hi', 6.8, 177.8)).toBe(6.8);
    expect(fitSizeU('x'.repeat(200), 6.8, 177.8)).toBe(2);
    expect(fitSizeU('', 6.8, 177.8)).toBe(6.8);
  });

  it('drops blank lines and picks the unit from the orientation', () => {
    const landscape = endCardLayout(card, false, 1920, 1080);
    expect(landscape.lines.map((l) => l.role)).toEqual(['headline']);
    expect(landscape.unit).toBe('h');
    expect(landscape.qrU).toBe(0);
    expect(endCardLayout(card, true, 1080, 1920)).toMatchObject({ unit: 'w', qrU: 62 });
    expect(endCardLayout(card, true, 1920, 1080).qrU).toBe(46);
  });

  it('caps a translation at 80% of its original line', () => {
    const layout = endCardLayout({ ...card, headlineSecondary: 'Second' }, false, 1920, 1080);
    const [primary, secondary] = layout.lines;
    expect(primary.sizeU).toBe(6.8);
    expect(secondary.sizeU).toBeCloseTo(5.0, 9);
    const tight = endCardLayout({ ...card, headline: 'x'.repeat(80), headlineSecondary: 'Hi' }, false, 1920, 1080);
    expect(tight.lines[1].sizeU).toBeCloseTo(tight.lines[0].sizeU * 0.8, 9);
  });
});

describe('parsePrefs', () => {
  it('returns defaults for missing, corrupt or non-object storage', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{not json')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('null')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('42')).toEqual(DEFAULT_PREFS);
  });

  it('keeps known values and ignores unknown ones field by field', () => {
    const prefs = parsePrefs(JSON.stringify({ aspect: '9:16', guides: false, backdrop: 'neon', endFormat: 'square' }));
    expect(prefs).toEqual({ aspect: '9:16', guides: false, backdrop: 'scene', endFormat: 'square' });
  });

  it('rejects values of the wrong type', () => {
    expect(parsePrefs(JSON.stringify({ aspect: 169, guides: 'yes', backdrop: ['dark'] }))).toEqual(DEFAULT_PREFS);
  });

  it('returns a fresh object, not the shared defaults', () => {
    expect(parsePrefs(null)).not.toBe(DEFAULT_PREFS);
  });
});
