import { TimelineItemTextStyle } from '../../../core/models/api.models';
import {
  FRAME_DESIGNS, MAX_CROP_EDGE, MAX_FRAME_IMAGES, MAX_FRAME_TEXTS, MAX_SUBTITLE_CUES, MIN_CUE_SECONDS, SubtitleCue,
  TEXT_MAX_CHARS, TEXT_MAX_LINES, TEXT_TOP_Y, applyFrameDesign, buildComparisonDiff, cuesFromScript, cuesToSrt,
  defaultFrameLayout, hexToRgba, isHexColor, isLayerActive, layerAspect, layerWindow, maxCharsPerLine, newFrameText,
  parseAccentRuns, parseSubtitleFile, readCrop, readFrameLayout, readMotion, resolveTextCard, resolveTextLook, sortCues,
  textCardOpacity, wrapText,
} from './text-overlay-layout';

const cue = (start: number, end: number, text: string, id = 'c'): SubtitleCue => ({ id, start, end, text });

/** Only the fields a test sets; the resolvers read nothing else. */
const style = (fields: Record<string, unknown>): TimelineItemTextStyle => fields as unknown as TimelineItemTextStyle;

describe('SRT export and import', () => {
  it('writes numbered blocks with comma-separated millisecond stamps', () => {
    expect(cuesToSrt([cue(1, 2.5, 'Hello')])).toBe('1\n00:00:01,000 --> 00:00:02,500\nHello\n');
  });

  it('writes hours and carries minutes correctly', () => {
    expect(cuesToSrt([cue(3661.007, 3662, 'x')])).toContain('01:01:01,007 --> 01:01:02,000');
  });

  it('exports cues in time order regardless of input order', () => {
    const srt = cuesToSrt([cue(5, 6, 'late'), cue(1, 2, 'early')]);
    expect(srt.indexOf('early')).toBeLessThan(srt.indexOf('late'));
    expect(srt.startsWith('1\n')).toBe(true);
  });

  it('exports nothing for no cues', () => {
    expect(cuesToSrt([])).toBe('');
  });

  it('round-trips cues through SRT, multi-line text included', () => {
    const original = [cue(0, 1.5, 'Hello'), cue(2, 3.25, 'Line one\nLine two'), cue(3725.5, 3727, 'Over an hour')];
    const back = parseSubtitleFile(cuesToSrt(original));
    expect(back.map((c) => [c.start, c.end, c.text])).toEqual(original.map((c) => [c.start, c.end, c.text]));
  });

  it('gives every parsed cue its own id', () => {
    const ids = parseSubtitleFile(cuesToSrt([cue(0, 1, 'a'), cue(1, 2, 'b')])).map((c) => c.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('parsing subtitle files', () => {
  it('reads CRLF line endings', () => {
    const out = parseSubtitleFile('1\r\n00:00:01,000 --> 00:00:02,000\r\nHi\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nThere\r\n');
    expect(out.map((c) => c.text)).toEqual(['Hi', 'There']);
  });

  it('reads lone CR line endings', () => {
    const out = parseSubtitleFile('1\r00:00:01,000 --> 00:00:02,000\rHi\r\r2\r00:00:03,000 --> 00:00:04,000\rThere');
    expect(out).toHaveLength(2);
  });

  it('ignores a leading byte order mark', () => {
    const out = parseSubtitleFile('﻿1\n00:00:01,000 --> 00:00:02,000\nHi\n');
    expect(out).toHaveLength(1);
    expect(out[0].start).toBe(1);
  });

  it('reads WebVTT: header skipped, short stamps, dots, and cue settings after the end time', () => {
    const vtt = 'WEBVTT\n\n00:01.000 --> 00:02.500 align:start position:10%\nHello\n';
    const out = parseSubtitleFile(vtt);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ start: 1, end: 2.5, text: 'Hello' });
  });

  it('treats short fractions as fractions of a second', () => {
    const out = parseSubtitleFile('00:00:01,5 --> 00:00:02,25\nHi');
    expect(out[0].start).toBe(1.5);
    expect(out[0].end).toBe(2.25);
  });

  it('strips styling tags and positioning codes', () => {
    const out = parseSubtitleFile('1\n00:00:01,000 --> 00:00:02,000\n{\\an8}<i>Hello</i> <b>world</b>\n');
    expect(out[0].text).toBe('Hello world');
  });

  it('drops blank lines inside a cue and trims each line', () => {
    const out = parseSubtitleFile('00:00:01,000 --> 00:00:02,000\n  a  \n<i></i>\n b \n');
    expect(out[0].text).toBe('a\nb');
  });

  it('returns nothing for empty, whitespace-only or timing-free input', () => {
    expect(parseSubtitleFile('')).toEqual([]);
    expect(parseSubtitleFile('   \n\n  ')).toEqual([]);
    expect(parseSubtitleFile('Just some prose\n\nwith no timings')).toEqual([]);
  });

  it('skips cues with unreadable timestamps but keeps the good ones', () => {
    const out = parseSubtitleFile('1\nsoon --> later\nBad\n\n2\n00:00:01,000 --> 00:00:02,000\nGood\n');
    expect(out.map((c) => c.text)).toEqual(['Good']);
  });

  it('skips a timing line with no end time', () => {
    expect(parseSubtitleFile('00:00:01,000 -->\nHi')).toEqual([]);
  });

  it('skips cues with no words', () => {
    expect(parseSubtitleFile('00:00:01,000 --> 00:00:02,000\n<i> </i>\n')).toEqual([]);
  });

  it('skips cues that end before they start or have no length', () => {
    const out = parseSubtitleFile('00:00:05,000 --> 00:00:04,000\nBackwards\n\n00:00:01,000 --> 00:00:01,000\nZero\n');
    expect(out).toEqual([]);
  });

  it('keeps a cue exactly half the minimum length and drops one shorter', () => {
    const half = MIN_CUE_SECONDS / 2;
    expect(parseSubtitleFile(`00:00:00,000 --> 00:00:00,${String(Math.round(half * 1000)).padStart(3, '0')}\nok`)).toHaveLength(1);
    expect(parseSubtitleFile('00:00:00,000 --> 00:00:00,050\nshort')).toHaveLength(0);
  });

  it('returns cues sorted by start even when the file is not', () => {
    const out = parseSubtitleFile('00:00:05,000 --> 00:00:06,000\nb\n\n00:00:01,000 --> 00:00:02,000\na\n');
    expect(out.map((c) => c.text)).toEqual(['a', 'b']);
  });

  it(`stops at ${MAX_SUBTITLE_CUES} cues`, () => {
    let file = '';
    for (let i = 0; i < MAX_SUBTITLE_CUES + 50; i++) {
      const s = i * 2;
      file += `${i + 1}\n00:00:${String(s % 60).padStart(2, '0')},000 --> 00:00:${String(s % 60).padStart(2, '0')},500\ncue ${i}\n\n`;
    }
    expect(parseSubtitleFile(file)).toHaveLength(MAX_SUBTITLE_CUES);
  });

  it(`clips an overlong cue to ${TEXT_MAX_CHARS} characters`, () => {
    const out = parseSubtitleFile(`00:00:01,000 --> 00:00:02,000\n${'x'.repeat(TEXT_MAX_CHARS * 3)}`);
    expect(out[0].text).toHaveLength(TEXT_MAX_CHARS);
  });
});

describe('sorting cues', () => {
  it('orders by start, then end, without touching the input', () => {
    const input = [cue(2, 3, 'c'), cue(1, 5, 'b'), cue(1, 2, 'a')];
    const snapshot = [...input];
    expect(sortCues(input).map((c) => c.text)).toEqual(['a', 'b', 'c']);
    expect(input).toEqual(snapshot);
  });
});

describe('cues from a script', () => {
  it('returns nothing for an empty window, a reversed window or a blank script', () => {
    expect(cuesFromScript('Hello there', 5, 5, 4)).toEqual([]);
    expect(cuesFromScript('Hello there', 10, 5, 4)).toEqual([]);
    expect(cuesFromScript('  \n  ', 0, 10, 4)).toEqual([]);
  });

  it('closes a cue at each sentence end and at the word limit', () => {
    const out = cuesFromScript('One two three four five. Six seven!', 0, 10, 3);
    expect(out.map((c) => c.text)).toEqual(['One two three', 'four five.', 'Six seven!']);
  });

  it('clamps words per cue to between 1 and 12', () => {
    const words = Array.from({ length: 30 }, (_, i) => `w${i}`).join(' ');
    expect(cuesFromScript(words, 0, 30, 0).map((c) => c.text.split(' ').length)[0]).toBe(1);
    expect(cuesFromScript(words, 0, 30, 99).map((c) => c.text.split(' ').length)[0]).toBe(12);
  });

  it('spreads cues contiguously across the window', () => {
    const out = cuesFromScript('Hello there. How are you today? Fine thanks.', 2, 12, 5);
    expect(out[0].start).toBe(2);
    expect(out[out.length - 1].end).toBeCloseTo(12, 1);
    for (let i = 1; i < out.length; i++) expect(out[i].start).toBeCloseTo(out[i - 1].end, 1);
  });

  it('gives longer cues more time', () => {
    const [short, long] = cuesFromScript('Hi. This is a much longer sentence indeed.', 0, 10, 12);
    expect(long.end - long.start).toBeGreaterThan(short.end - short.start);
  });

  it(`never makes more than ${MAX_SUBTITLE_CUES} cues`, () => {
    expect(cuesFromScript('Go. '.repeat(MAX_SUBTITLE_CUES * 2), 0, 600, 4)).toHaveLength(MAX_SUBTITLE_CUES);
  });

  it('handles CRLF paragraphs', () => {
    expect(cuesFromScript('one\r\ntwo', 0, 4, 12).map((c) => c.text)).toEqual(['one', 'two']);
  });
});

describe('wrapText', () => {
  // 36 px on a square frame: 0.9 * 360 / (0.6 * 36) = 15 characters per line.
  const wrap = (t: string) => wrapText(t, 36, 360, 360);

  it('has a known line width for the fixtures below', () => {
    expect(maxCharsPerLine(36, 360, 360)).toBe(15);
  });

  it('breaks at words once a line is full', () => {
    expect(wrap('hello brave new world')).toEqual(['hello brave new', 'world']);
  });

  it('keeps a line that exactly fits', () => {
    expect(wrap('123456789012345')).toEqual(['123456789012345']);
  });

  it('splits a word longer than a line into full-width pieces', () => {
    expect(wrap('a'.repeat(40))).toEqual(['a'.repeat(15), 'a'.repeat(15), 'a'.repeat(10)]);
  });

  it('puts a long word on its own lines after the text before it', () => {
    expect(wrap(`hi ${'b'.repeat(20)}`)).toEqual(['hi', 'b'.repeat(15), 'bbbbb']);
  });

  it('returns nothing for empty, blank, or unusable frame sizes', () => {
    expect(wrap('')).toEqual([]);
    expect(wrap('   \n  ')).toEqual([]);
    expect(wrapText('hi', 36, 0, 360)).toEqual([]);
    expect(wrapText('hi', 36, 360, -1)).toEqual([]);
  });

  it('keeps explicit breaks, including a blank line in the middle', () => {
    expect(wrap('one\n\ntwo')).toEqual(['one', '', 'two']);
  });

  it('trims blank lines from both ends and normalises CRLF', () => {
    expect(wrap('\r\n\r\none\r\ntwo\r\n\r\n')).toEqual(['one', 'two']);
  });

  it('collapses repeated spaces', () => {
    expect(wrap('a    b')).toEqual(['a b']);
  });

  it(`shows at most ${TEXT_MAX_LINES} lines`, () => {
    expect(wrap(Array.from({ length: 20 }, (_, i) => `line${i}`).join('\n'))).toHaveLength(TEXT_MAX_LINES);
  });

  it(`reads at most ${TEXT_MAX_CHARS} characters`, () => {
    const lines = wrapText('word '.repeat(500), 8, 360, 360); // small font: wide lines, many words
    expect(lines.join(' ').length).toBeLessThanOrEqual(TEXT_MAX_CHARS);
    // 'x' on line 7+ would only show if the clip failed: the marker sits past the limit.
    expect(wrapText('a'.repeat(TEXT_MAX_CHARS) + ' tail', 8, 360, 360).join('')).not.toContain('tail');
  });

  it('never goes below four characters per line, however big the type', () => {
    expect(maxCharsPerLine(200, 100, 100)).toBe(4);
  });

  it('fits more on a wider frame at the same size', () => {
    expect(maxCharsPerLine(36, 720, 360)).toBeGreaterThan(maxCharsPerLine(36, 360, 360));
  });

  it('treats a non-finite font size as the default', () => {
    expect(maxCharsPerLine(Number.NaN, 360, 360)).toBe(maxCharsPerLine(36, 360, 360));
  });
});

describe('colour helpers', () => {
  it('accepts only #rrggbb', () => {
    expect(isHexColor('#a1B2c3')).toBe(true);
    for (const bad of ['#fff', '#12345', '#1234567', 'ffffff', '#gggggg', 'rgb(0,0,0)', '', null, undefined]) {
      expect(isHexColor(bad as string | null | undefined)).toBe(false);
    }
  });

  it('turns hex and opacity into rgba', () => {
    expect(hexToRgba('#ff8000', 0.5)).toBe('rgba(255,128,0,0.5)');
  });

  it('clamps opacity and falls back to black for a bad colour', () => {
    expect(hexToRgba('#ffffff', 7)).toBe('rgba(255,255,255,1)');
    expect(hexToRgba('#ffffff', -1)).toBe('rgba(255,255,255,0)');
    expect(hexToRgba('nope', 1)).toBe('rgba(0,0,0,1)');
  });
});

describe('resolveTextLook', () => {
  it('uses the default style for a missing one', () => {
    expect(resolveTextLook(null)).toMatchObject({ fontSize: 28, color: '#ffffff', box: 'box', boxOpacity: 0.6, x: 50, y: 86 });
    expect(resolveTextLook(undefined).accentColor).toBeUndefined();
  });

  it('places top, center and bottom text', () => {
    expect(resolveTextLook(style({ fontSize: 20, position: 'top' })).y).toBe(TEXT_TOP_Y);
    expect(resolveTextLook(style({ fontSize: 20, position: 'center' })).y).toBe(50);
    expect(resolveTextLook(style({ fontSize: 20, position: 'bottom' })).y).toBe(86);
  });

  it('clamps a custom position into the frame', () => {
    const look = resolveTextLook(style({ fontSize: 20, position: 'custom', x: 150, y: -5 }));
    expect([look.x, look.y]).toEqual([100, 0]);
  });

  it('clamps font size and outline, and falls back when they are not numbers', () => {
    expect(resolveTextLook(style({ fontSize: 1 })).fontSize).toBe(8);
    expect(resolveTextLook(style({ fontSize: 9999 })).fontSize).toBe(200);
    expect(resolveTextLook(style({ fontSize: Number.NaN })).fontSize).toBe(36);
    expect(resolveTextLook(style({ fontSize: '30' })).fontSize).toBe(36);
    expect(resolveTextLook(style({ fontSize: 20, outlineWidth: 99 })).outlineWidth).toBe(10);
  });

  it('lowercases good colours and replaces bad ones', () => {
    const look = resolveTextLook(style({ fontSize: 20, color: '#ABCDEF', accentColor: '#FACC15', outlineColor: 'red' }));
    expect(look).toMatchObject({ color: '#abcdef', accentColor: '#facc15', outlineColor: '#000000' });
    expect(resolveTextLook(style({ fontSize: 20, color: '#fff' })).color).toBe('#ffffff');
  });

  it('reads an explicit plate, rejecting unknown plate kinds and clamping opacity', () => {
    expect(resolveTextLook(style({ fontSize: 20, boxStyle: 'band', boxColor: '#E11D48', boxOpacity: 3 })))
      .toMatchObject({ box: 'band', boxColor: '#e11d48', boxOpacity: 1 });
    expect(resolveTextLook(style({ fontSize: 20, boxStyle: 'weird' })).box).toBe('none');
  });

  it('converts the old CSS background colours of items saved before plates', () => {
    expect(resolveTextLook(style({ backgroundColor: 'rgba(255, 0, 128, 0.5)' })))
      .toMatchObject({ box: 'box', boxColor: '#ff0080', boxOpacity: 0.5 });
    expect(resolveTextLook(style({ backgroundColor: 'rgb(300,0,0)' })))
      .toMatchObject({ boxColor: '#ff0000', boxOpacity: 1 });
    expect(resolveTextLook(style({ backgroundColor: '#112233' }))).toMatchObject({ box: 'box', boxColor: '#112233', boxOpacity: 1 });
    expect(resolveTextLook(style({ backgroundColor: 'transparent' })).box).toBe('none');
    expect(resolveTextLook(style({})).box).toBe('none');
    expect(resolveTextLook(style({ backgroundColor: 'red' }))).toMatchObject({ box: 'box', boxColor: '#000000', boxOpacity: 0.6 });
  });
});

describe('text cards', () => {
  it('has no card without a valid colour', () => {
    expect(resolveTextCard(null)).toBeNull();
    expect(resolveTextCard(style({ cardColor: 'blue' }))).toBeNull();
    expect(resolveTextCard(style({}))).toBeNull();
  });

  it('has no card when it is fully transparent', () => {
    expect(resolveTextCard(style({ cardColor: '#112233', cardOpacity: 0 }))).toBeNull();
  });

  it('resolves colour case, opacity bounds and unknown effects', () => {
    expect(resolveTextCard(style({ cardColor: '#ABCDEF' }))).toEqual({ color: '#abcdef', opacity: 1, effect: 'none' });
    expect(resolveTextCard(style({ cardColor: '#000000', cardOpacity: 5, cardEffect: 'vignette' }))?.opacity).toBe(1);
    expect(resolveTextCard(style({ cardColor: '#000000', cardEffect: 'sparkle' }))?.effect).toBe('none');
  });

  it('shows a still card at full strength only while the text is on screen', () => {
    const card = { color: '#000000', opacity: 0.8, effect: 'none' as const };
    expect(textCardOpacity(card, 1, 1, 3, 0.5, 0.5)).toBe(0.8);
    expect(textCardOpacity(card, 0.99, 1, 3, 0.5, 0.5)).toBe(0);
    expect(textCardOpacity(card, 3, 1, 3, 0.5, 0.5)).toBe(0);
  });

  it('ramps a fading card in and out linearly', () => {
    const card = { color: '#000000', opacity: 1, effect: 'fade' as const };
    expect(textCardOpacity(card, 0, 0, 10, 2, 2)).toBe(0);
    expect(textCardOpacity(card, 1, 0, 10, 2, 2)).toBeCloseTo(0.5);
    expect(textCardOpacity(card, 5, 0, 10, 2, 2)).toBe(1);
    expect(textCardOpacity(card, 9, 0, 10, 2, 2)).toBeCloseTo(0.5);
  });

  it('limits each fade to half the time on screen', () => {
    const card = { color: '#000000', opacity: 1, effect: 'fade' as const };
    expect(textCardOpacity(card, 0.5, 0, 1, 10, 10)).toBe(1);
  });
});

describe('accent runs and comparison strips', () => {
  it('splits bracketed text into accent runs', () => {
    expect(parseAccentRuns('a [b] c', '#facc15')).toEqual([
      { text: 'a ', accent: false }, { text: 'b', accent: true }, { text: ' c', accent: false },
    ]);
  });

  it('leaves the line whole without an accent colour, brackets, or a closing bracket', () => {
    expect(parseAccentRuns('a [b]', undefined)).toEqual([{ text: 'a [b]', accent: false }]);
    expect(parseAccentRuns('a [b', '#facc15')).toEqual([{ text: 'a [b', accent: false }]);
    expect(parseAccentRuns('', '#facc15')).toEqual([]);
  });

  it('drops empty brackets', () => {
    expect(parseAccentRuns('a[]b', '#facc15').map((r) => r.text)).toEqual(['a', 'b']);
  });

  it('brackets the changed letters in a comparison', () => {
    expect(buildComparisonDiff('Keshav', 'Kashav')).toBe('Keshav → K[a]shav');
    expect(buildComparisonDiff('', 'new')).toBe('[new]');
    expect(buildComparisonDiff('same', '')).toBe('same');
    expect(buildComparisonDiff('', '  ')).toBe('Original → Ch[a]nged');
  });
});

describe('frame layout defaults and windows', () => {
  it('starts with a headline and a caption, no images or cues', () => {
    const layout = defaultFrameLayout();
    expect(layout.texts.map((t) => t.label)).toEqual(['Headline', 'Caption']);
    expect(layout.bars).toBe('auto');
    expect(layout.images).toEqual([]);
    expect(layout.subtitles.cues).toEqual([]);
  });

  it('labels further text layers by number', () => {
    const two = defaultFrameLayout().texts;
    expect(newFrameText([...two, ...two]).label).toBe('Text 5');
  });

  it('keeps a layer window inside the video', () => {
    expect(layerWindow({}, 10)).toEqual([0, 10]);
    expect(layerWindow({ start: -5, end: 99 }, 10)).toEqual([0, 10]);
    expect(layerWindow({ start: 20 }, 10)).toEqual([10, 10]);
    expect(layerWindow({ start: 6, end: 2 }, 10)).toEqual([6, 6]);
  });

  it('treats the end of a window as exclusive', () => {
    expect(isLayerActive({ start: 1, end: 3 }, 1, 10)).toBe(true);
    expect(isLayerActive({ start: 1, end: 3 }, 3, 10)).toBe(false);
    expect(isLayerActive({}, 9.99, 10)).toBe(true);
  });

  it('restyles by half of the frame, keeping words and position', () => {
    const design = FRAME_DESIGNS[0];
    const layout = defaultFrameLayout();
    layout.texts[0].text = 'Top words';
    const out = applyFrameDesign(layout, design);
    expect(out.bars).toBe(design.bars);
    expect(out.texts[0]).toMatchObject({ text: 'Top words', style: { fontSize: design.topSize, y: layout.texts[0].style.y } });
    expect(out.texts[1].style.fontSize).toBe(design.bottomSize);
  });

  it('computes a layer aspect from the source shape less the crop', () => {
    const crop = { left: 25, top: 0, right: 25, bottom: 0 };
    expect(layerAspect({ crop, sourceAspect: 2 })).toBe(1);
    expect(layerAspect({ crop, sourceAspect: null })).toBeNull();
    expect(layerAspect({ crop: { left: 0, top: 50, right: 0, bottom: 50 }, sourceAspect: 2 })).toBeNull();
  });
});

describe('reading saved layouts', () => {
  it('falls back to the default for anything that is not an object', () => {
    for (const raw of [null, undefined, 'x', 42, true]) {
      const layout = readFrameLayout(raw);
      expect(layout.bars).toBe('auto');
      expect(layout.texts).toHaveLength(2);
      expect(layout.images).toEqual([]);
    }
  });

  it('survives an empty object and wrong-typed collections', () => {
    const layout = readFrameLayout({ texts: 'no', images: {}, subtitles: 7, bars: 'sideways', barColor: 'red' });
    expect(layout.bars).toBe('auto');
    expect(layout.barColor).toBe('#111827');
    expect(layout.images).toEqual([]);
    expect(layout.subtitles.cues).toEqual([]);
  });

  it('turns the old fixed top and bottom into the first two text layers', () => {
    const layout = readFrameLayout({ top: { text: 'Old top' }, bottom: { text: 'Old bottom' } });
    expect(layout.texts.map((t) => t.text)).toEqual(['Old top', 'Old bottom']);
    expect(layout.texts.map((t) => t.label)).toEqual(['Headline', 'Caption']);
  });

  it('reads text layers, clipping text, id and label and falling back on non-objects', () => {
    const layout = readFrameLayout({
      texts: [{ id: 'i'.repeat(100), label: 'l'.repeat(100), text: 't'.repeat(TEXT_MAX_CHARS + 50), start: -1, end: 4 }, 'junk', null],
    });
    const [first, second, third] = layout.texts;
    expect(first.id).toHaveLength(64);
    expect(first.label).toHaveLength(40);
    expect(first.text).toHaveLength(TEXT_MAX_CHARS);
    expect(first.start).toBeNull();
    expect(first.end).toBe(4);
    expect(second.label).toBe('Caption');
    expect(third.label).toBe('Text 3');
  });

  it(`keeps at most ${MAX_FRAME_TEXTS} text layers and ${MAX_FRAME_IMAGES} images`, () => {
    const layout = readFrameLayout({
      texts: Array.from({ length: 50 }, () => ({ text: 'x' })),
      images: Array.from({ length: 50 }, (_, i) => ({ assetId: `a${i}` })),
    });
    expect(layout.texts).toHaveLength(MAX_FRAME_TEXTS);
    expect(layout.images).toHaveLength(MAX_FRAME_IMAGES);
  });

  it('merges a saved text style over the default', () => {
    const layout = readFrameLayout({ texts: [{ style: { color: '#123456' } }] });
    expect(layout.texts[0].style.color).toBe('#123456');
    expect(layout.texts[0].style.position).toBe('custom');
  });

  it('drops images with no asset and clamps the rest', () => {
    const layout = readFrameLayout({
      images: [
        { name: 'no asset' }, 5, null,
        { assetId: 'a', x: 500, y: -1, width: 1, opacity: 9, shape: 'star', borderWidth: 99, borderColor: 'red',
          sourceAspect: 100, trimStart: -3, animInDuration: 99, crop: { left: 80 } },
      ],
    });
    expect(layout.images).toHaveLength(1);
    expect(layout.images[0]).toMatchObject({
      kind: 'image', x: 100, y: 0, width: 3, opacity: 1, shape: 'rect', borderWidth: 24, borderColor: '#ffffff',
      sourceAspect: 20, trimStart: 0, animInDuration: 8,
    });
    expect(layout.images[0].crop.left).toBe(MAX_CROP_EDGE);
  });

  it('keeps old images cutting in and out, but reads saved animations', () => {
    const [old, animated] = readFrameLayout({
      images: [{ assetId: 'a', animOut: 'zoom' }, { assetId: 'b', animIn: 'pop', animOut: 'bogus' }],
    }).images;
    expect([old.animIn, old.animOut]).toEqual(['none', 'none']);
    expect([animated.animIn, animated.animOut]).toEqual(['pop', 'none']);
  });

  it('reads video layers and ignores unknown kinds', () => {
    const [video, other] = readFrameLayout({ images: [{ assetId: 'a', kind: 'video' }, { assetId: 'b', kind: 'gif' }] }).images;
    expect(video.kind).toBe('video');
    expect(other.kind).toBe('image');
  });

  it('keeps good cues, sorted, and drops malformed ones', () => {
    const layout = readFrameLayout({
      subtitles: {
        cues: [
          { start: 5, end: 6, text: 'b' },
          { start: 1, end: 2, text: 'a', id: 'keep' },
          { start: -1, end: 2, text: 'negative' },
          { start: '1', end: 2, text: 'string time' },
          { start: 1, end: Number.NaN, text: 'nan' },
          { start: 3, end: 3.01, text: 'too short' },
          { start: 3, end: 4, text: 7 },
          'junk',
        ],
      },
    });
    expect(layout.subtitles.cues.map((c) => c.text)).toEqual(['a', 'b']);
    expect(layout.subtitles.cues[0].id).toBe('keep');
  });

  it(`reads at most ${MAX_SUBTITLE_CUES} cues and clips their text`, () => {
    const cues = Array.from({ length: MAX_SUBTITLE_CUES + 20 }, (_, i) => ({ start: i, end: i + 1, text: 'y'.repeat(TEXT_MAX_CHARS + 10) }));
    const out = readFrameLayout({ subtitles: { cues } }).subtitles.cues;
    expect(out).toHaveLength(MAX_SUBTITLE_CUES);
    expect(out[0].text).toHaveLength(TEXT_MAX_CHARS);
  });
});

describe('reading crops and motions', () => {
  it('clamps each crop edge and defaults the missing ones', () => {
    expect(readCrop({ left: -4, top: 80, right: Number.NaN, bottom: 10 })).toEqual({ left: 0, top: MAX_CROP_EDGE, right: 0, bottom: 10 });
    expect(readCrop(null)).toEqual({ left: 0, top: 0, right: 0, bottom: 0 });
    expect(readCrop('x')).toEqual({ left: 0, top: 0, right: 0, bottom: 0 });
  });

  it('accepts known motions and falls back for anything else', () => {
    expect(readMotion('slide-up', 'none')).toBe('slide-up');
    expect(readMotion('bogus', 'fade')).toBe('fade');
    expect(readMotion(3, 'fade')).toBe('fade');
    expect(readMotion(undefined, 'zoom')).toBe('zoom');
  });
});
