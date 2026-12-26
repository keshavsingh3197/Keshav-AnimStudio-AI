import { COMEDY_FX_SAMPLE_URL, activeFx, fitPeak, fxFromTag, fxShake, parseFx, popScale } from './comedy-fx';
import { musicFromWord } from './comedy-music';

describe('comedy sound effects in the dialogue', () => {
  it('takes effect tags out of a line, each with where in it it goes off', () => {
    const p = parseFx('Who ate it? [sting] I only smelled it! [whoosh]');
    expect(p.text).toBe('Who ate it? I only smelled it!');
    expect(p.marks.map((m) => m.fx)).toEqual(['sting', 'whoosh']);
    expect(p.marks[0].pos).toBeCloseTo('Who ate it?'.length / p.text.length, 5);
    expect(p.marks[1].pos).toBe(1);
  });

  it('reads the words you would naturally type, and your own pop-up word', () => {
    expect(fxFromTag('POW')).toBe('crash');
    expect(fxFromTag('ba-dum-tss')).toBe('rimshot');
    expect(fxFromTag('haha')).toBe('laugh');
    expect(fxFromTag('vine boom')).toBe('meme');
    expect(fxFromTag('gussa')).toBe('rage');
    expect(fxFromTag('record scratch')).toBe('scratch');
    expect(parseFx('चुप! [crash: धड़ाम!]').marks[0]).toEqual({ fx: 'crash', pos: 1, word: 'धड़ाम!' });
    // A news tag keeps its words for the BREAKING strip and plays no sound.
    const news = parseFx('[news: SP ne truck pakda] Live dekhiye!');
    // A whole headline fits in the tag (it used to stop at 80 characters, and the tag was then read out as the line).
    const headline = 'BREAKING NEWS — एसपी साहब ने दस लॉरियाँ रंगे हाथों पकड़ीं, पूरा इलाका हैरान, देखिए सीधा प्रसारण!';
    expect(headline.length).toBeGreaterThan(80);
    const long = parseFx(`[news: ${headline}] Live dekhiye!`);
    expect(long.text).toBe('Live dekhiye!');
    expect(long.looks).toEqual([{ look: 'news', pos: 0, word: headline }]);
    // The lorry's tag keeps the side it names, and is a look, not a sound.
    const lorry = parseFx('Kholo! [truck_open: left]');
    expect(lorry.looks).toEqual([{ look: 'truck-open', pos: 1, word: 'left' }]);
    expect(lorry.marks).toEqual([]);
    expect(news.looks[0]).toEqual({ look: 'news', pos: 0, word: 'SP ne truck pakda' });
    expect(news.marks).toEqual([]);
  });

  it('reads the background music asked for, in English or Hindi', () => {
    expect(musicFromWord('Chase')).toBe('chase');
    expect(musicFromWord('जासूस')).toBe('sneaky');
    expect(musicFromWord('happy ending')).toBe('happy');
    expect(musicFromWord('off')).toBe('none');
    expect(musicFromWord('mass hero')).toBe('epic');
    expect(fxFromTag('dhamaka')).toBe('crash');
    expect(musicFromWord('disco')).toBeNull();
  });

  it('leaves tags it does not know in the line, and lists only word-like ones', () => {
    const p = parseFx('Page [1] then [kaboom] here');
    expect(p.text).toBe('Page [1] then [kaboom] here');
    expect(p.marks).toEqual([]);
    expect(p.unknown).toEqual(['kaboom']);
  });

  it('takes trailer look tags out of the line: the zoom is the camera, fire also growls, a card keeps its words', () => {
    const p = parseFx('[zoom_in] Jhukega nahi! [shake] [fire] [card: IN A WORLD: CHAI]');
    expect(p.text).toBe('Jhukega nahi!');
    expect(p.looks.map((l) => l.look)).toEqual(['zoom-in', 'shake', 'fire', 'card']);
    expect(p.looks[0].pos).toBe(0);
    expect(p.looks[1].pos).toBe(1);
    expect(p.looks[3].word).toBe('IN A WORLD: CHAI');
    expect(p.marks.map((m) => m.fx)).toEqual(['rage']);
  });

  it('shows a pop-up only while it lasts, and the shake dies away', () => {
    const cues = [{ fx: 'crash' as const, at: 2, word: null }];
    expect(activeFx(cues, 1.9)).toEqual([]);
    expect(activeFx(cues, 2.2)[0].k).toBeCloseTo(0.25, 5);
    expect(activeFx(cues, 2.9)).toEqual([]);
    expect(fxShake(activeFx(cues, 2.6), 1000)).toEqual({ dx: 0, dy: 0 });
    expect(popScale(0.15)).toBeCloseTo(1.25, 5);
    expect(popScale(1)).toBeCloseTo(0, 9);
  });

  it('scales a rendered effect down only when its loudest sample is over the ceiling', () => {
    const fake = (values: number[]) => {
      const data = Float32Array.from(values);
      return { numberOfChannels: 1, getChannelData: () => data, data } as unknown as AudioBuffer & { data: Float32Array };
    };
    const loud = fake([0.2, -1.6, 0.8]);
    fitPeak(loud, 0.97);
    expect(Math.max(...Array.from(loud.data, Math.abs))).toBeCloseTo(0.97, 5);
    expect(loud.data[0] / loud.data[2]).toBeCloseTo(0.25, 5);
    const quiet = fake([0.1, -0.5, 0.9]);
    fitPeak(quiet, 0.97);
    expect(Array.from(quiet.data)).toEqual(Array.from(Float32Array.from([0.1, -0.5, 0.9])));
  });
});

describe('the sounds of drinking with a friend and of checking a revolver', () => {
  it('reads the clink and the cylinder tags by the names you would type', () => {
    expect([fxFromTag('clink'), fxFromTag('clank'), fxFromTag('next bottle')]).toEqual(['clink', 'clink', 'clink']);
    expect([fxFromTag('spin'), fxFromTag('cylinder'), fxFromTag('bullet check')]).toEqual(['spin', 'spin', 'spin']);
    const p = parseFx('Dekh! [cylinder: CLICK-CLICK-CLACK!]');
    expect(p.marks).toEqual([{ fx: 'spin', pos: 1, word: 'CLICK-CLICK-CLACK!' }]);
  });

  it('supports extracted desi comedy SFX tags and maps them to real WAV samples', () => {
    expect([fxFromTag('bleat'), fxFromTag('goat'), fxFromTag('bakri')]).toEqual(['bleat', 'bleat', 'bleat']);
    expect([fxFromTag('sneaky'), fxFromTag('tiptoe'), fxFromTag('pizzicato')]).toEqual(['sneaky', 'sneaky', 'sneaky']);
    expect(fxFromTag('wrench')).toBe('clink');
    expect(COMEDY_FX_SAMPLE_URL.whoosh).toBe('/sfx/memes/break_whoosh.wav');
    expect(COMEDY_FX_SAMPLE_URL.bleat).toBe('/sfx/memes/goat_bleat.wav');
    expect(COMEDY_FX_SAMPLE_URL.sneaky).toBe('/sfx/memes/sneaky_plink.wav');
    expect(COMEDY_FX_SAMPLE_URL.sad).toBe('/sfx/memes/sad_trombone.wav');
  });
});
