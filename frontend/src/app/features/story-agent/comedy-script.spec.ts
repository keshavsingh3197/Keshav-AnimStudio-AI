import { COMEDY_FX } from '../video-cartoon/comedy-fx';
import { SAMPLE_COMEDY, parseComedyScript, scriptGuide } from './comedy-script';

describe('comedy script → movie', () => {
  it('reads riding and non-contact stunt actions with an optional named partner', () => {
    const s = parseComedyScript(`[CAST]: Pappu | youth
[CAST]: Chintu | child
[SCENE]: street
[Pappu]: (happy, bicycle) Tring!
[Chintu]: (excited, bike) Vroom!
[Pappu]: (proud, car) Beep!
[Chintu]: (laughing, kick, target=Pappu) Missed!
[Pappu]: (surprised, tumble) Wheee!`);
    expect(s.scenes[0].lines!.map((l) => l.gesture)).toEqual(['ride-bicycle', 'ride-motorcycle', 'drive-car', 'pretend-kick', 'tumble']);
    expect(s.scenes[0].lines![3].target).toBe('Pappu');
    expect(s.scenes[0].lines![3].text).toBe('Missed!');
    expect(s.warnings).toEqual([]);
  });

  it('puts a silent named partner on stage and warns about invalid or self partners', () => {
    const s = parseComedyScript(`[CAST]: Pappu | youth
[CAST]: Chintu | child
[Pappu]: (pretend-punch, target=Chintu) Missed!
[Pappu]: (pretend-kick, target=Nobody) Whoops!
[Pappu]: (dodge, target=Pappu) Not me!`);
    expect(s.scenes[0].onScreen).toEqual(['Pappu', 'Chintu']);
    expect(s.warnings).toHaveLength(2);
    expect(s.warnings[0]).toContain('Nobody');
  });
  it('reads the cast with each role and voice, the scenes and the cameras', () => {
    const s = parseComedyScript(`[TITLE]: Samosa
[STYLE]: 3D
[FORMAT]: Vertical
[CAST]: Pappu | youth | mustard hoodie | voice=man
[CAST]: Chintu | kid | red shirt
[SCENE]: empty hall
[SCENE]: kitchen | morning | camera=360
[Pappu]: (surprised, facepalm) Who ate it? [sting]
Chintu: Not me!`);
    expect(s.title).toBe('Samosa');
    expect(s.style).toBe('3d');
    expect(s.format).toBe('Vertical');
    expect(s.cast).toEqual([
      { name: 'Pappu', role: 'scholar', look: 'mustard hoodie', voice: 'man' },
      { name: 'Chintu', role: 'child', look: 'red shirt', voice: 'child' },
    ]);
    // The scene with no lines is dropped, and the camera stays with the kitchen.
    expect(s.scenes.map((x) => x.headline)).toEqual(['kitchen']);
    expect(s.cameras).toEqual({ 1: 'turn' });
    expect(s.scenes[0].lines).toEqual([
      { speaker: 'Pappu', text: 'Who ate it? [sting]', emotion: 'surprised', gesture: 'facepalm' },
      { speaker: 'Chintu', text: 'Not me!', emotion: null, gesture: null },
    ]);
    expect(s.scenes[0].narration).toBe('Who ate it? Not me!');
    expect(s.scenes[0].onScreen).toEqual(['Pappu', 'Chintu']);
  });

  it('puts [SFX] and [MEME] on the line before, and an action in brackets makes its sound', () => {
    const s = parseComedyScript(`[CAST]: Mummy | mother
[Mummy]: Pappu!
[SFX]: rimshot
[Mummy]: (angry, run) Come here!
[MEME]: shocked_face | What?!`);
    expect(s.scenes[0].lines!.map((l) => l.text)).toEqual(['Pappu! [rimshot]', 'Come here! [whoosh] [meme: What?!]']);
    expect(s.cast[0].role).toBe('woman');
  });

  it('gives a meme its sound and reads the music for the movie and per scene', () => {
    const s = parseComedyScript(`[MUSIC]: comedy
[SCENE]: kitchen | music=chase
[A]: Hi
[MEME]: laugh | LOL
[SCENE]: park
[MUSIC]: none
[A]: Bye
[MUSIC]: disco`);
    expect(s.scenes[0].lines![0].text).toBe('Hi [laugh] [meme: LOL]');
    expect(s.musicDefault).toBe('comedy');
    expect(s.music).toEqual({ 1: 'chase', 2: 'none' });
    expect(s.warnings.some((w) => w.includes('disco'))).toBe(true);
  });

  it('writes a template for any AI tool with every effect and the sample in it', () => {
    const guide = scriptGuide();
    for (const f of COMEDY_FX) expect(guide).toContain(`[${f.id}]`);
    expect(guide).toContain('[MUSIC]');
    expect(guide).toContain(SAMPLE_COMEDY);
  });

  it('makes a cartoon for a speaker not in the cast, and says so', () => {
    const s = parseComedyScript(`[Dadaji]: I saw everything!
[NARRATOR]: He did not.
[CAST]: Bob | elder | voice=Puck`);
    expect(s.cast.map((c) => [c.name, c.role])).toEqual([['Dadaji', 'elder'], ['Bob', 'elder']]);
    expect(s.scenes[0].lines![1].speaker).toBe('narrator');
    expect(s.warnings.some((w) => w.includes('Dadaji'))).toBe(true);
    expect(s.warnings.some((w) => w.includes('Puck'))).toBe(true);
  });

  it('reads the sample: five characters (a monkey too), three scenes, a 360° park', () => {
    const s = parseComedyScript(SAMPLE_COMEDY);
    expect(s.cast.length).toBe(5);
    expect(s.cast.find((c) => c.name === 'बंदर')?.role).toBe('monkey');
    expect(parseComedyScript('[Bandar]: hehe').cast[0].role).toBe('monkey');
    expect(s.scenes.length).toBe(3);
    expect(s.cameras).toEqual({ 1: 'push', 3: 'turn' });
    expect(s.music).toEqual({ 1: 'chase', 2: 'sneaky', 3: 'happy' });
    expect(s.warnings).toEqual([]);
  });
});
