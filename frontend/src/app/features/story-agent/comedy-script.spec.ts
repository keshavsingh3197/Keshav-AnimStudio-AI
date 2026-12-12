import { isNight, placeKind } from '../video-cartoon/cartoon-toon';
import { COMEDY_FX } from '../video-cartoon/comedy-fx';
import { SAMPLE_COMEDY, SAMPLE_GANG, SAMPLE_SPOOF, SAMPLE_TRAILER, parseComedyScript, scriptGuide, withStyleLine } from './comedy-script';
import { movieTimeline } from './movie-timeline';
import { planMovie } from './story-movie';

describe('comedy script → movie', () => {
  it('reads a trailer spoof: bars, narrated title cards, scene looks and tag lines for the next line', () => {
    const s = parseComedyScript(`[TRAILER]: on
[CAST]: Pappu | youth
[SCENE]: street | night | look=flashback, rain
[CARD]: In a world
[SHAKE] [DUST]
[Pappu]: (angry) [zoom_in] Never! [fire]`);
    expect(s.letterbox).toBe(true);
    expect(s.looks).toEqual({ 1: ['flashback', 'rain'] });
    expect(s.scenes[0].lines!.map((l) => l.speaker)).toEqual(['narrator', 'Pappu']);
    expect(s.scenes[0].narration).toBe('In a world Never!');
    expect(s.warnings).toEqual([]);

    const movie = planMovie(s.scenes, () => true, (sc) => sc.estimatedSeconds);
    const looks = movie[0].looks!;
    expect(looks.map((l) => l.look).sort()).toEqual(['card', 'dust', 'fire', 'shake', 'zoom-in']);
    const said = movie[0].timeline.lines[1];
    expect(looks.find((l) => l.look === 'shake')!.at).toBeCloseTo(said.start, 5);
    expect(looks.find((l) => l.look === 'card')!.word).toBe('In a world');
    expect(movie[0].timeline.lines.map((l) => l.line.text)).toEqual(['In a world', 'Never!']);

    const json = movieTimeline({
      title: s.title, format: s.format, style: s.style, letterbox: s.letterbox, cast: s.cast, movie,
      cameraOf: () => 'auto', musicOf: () => null, sceneLooks: (n) => s.looks[n] ?? [],
    }) as { schema: string; letterbox: boolean; scenes: { looks: string[]; lines: { speaker: string; emotion: string }[]; trailerLooks: { look: string }[] }[] };
    expect(json.schema).toBe('animstudio.movie-timeline/1');
    expect(json.letterbox).toBe(true);
    expect(json.scenes[0].looks).toEqual(['flashback', 'rain']);
    expect(json.scenes[0].lines[1]).toEqual(expect.objectContaining({ speaker: 'Pappu', emotion: 'angry' }));
    expect(json.scenes[0].trailerLooks.length).toBe(5);
    expect(json).not.toHaveProperty('rig');

    const withLips = movieTimeline({
      title: s.title, format: s.format, style: s.style, letterbox: s.letterbox, cast: s.cast, movie,
      cameraOf: () => 'auto', musicOf: () => null, sceneLooks: () => [],
      mouthCuesOf: () => [{ start: 0.5, end: 0.75, value: 'D' }],
    }) as { mouthShapes: Record<string, string>; rig: { joints: unknown }; scenes: { lines: { mouthCues?: unknown }[] }[] };
    expect(withLips.mouthShapes['X']).toBeTruthy();
    expect(withLips.rig.joints).toBeTruthy();
    expect(withLips.scenes[0].lines[0].mouthCues).toBeUndefined();
    expect(withLips.scenes[0].lines[1].mouthCues).toEqual([{ start: movie[0].start + 0.5, end: movie[0].start + 0.75, value: 'D' }]);
  });

  it('reads the trailer spoof sample with no warnings', () => {
    const s = parseComedyScript(SAMPLE_TRAILER);
    expect(s.warnings).toEqual([]);
    expect(s.scenes.length).toBe(4);
    expect(s.letterbox).toBe(true);
    expect(scriptGuide()).toContain('[zoom_in]');
  });

  it('reads the action spoof sample: vehicles, jump, epic music, explosion and its page settings', () => {
    const s = parseComedyScript(SAMPLE_SPOOF);
    expect(s.warnings).toEqual([]);
    expect(s.scenes.length).toBe(5);
    expect(s.musicDefault).toBe('epic');
    const gestures = s.scenes.flatMap((sc) => sc.lines!.map((l) => l.gesture));
    for (const g of ['drive-jeep', 'drive-truck', 'fly-helicopter', 'jump']) expect(gestures).toContain(g);
    expect(s.settings.musicVolume).toBeCloseTo(0.4, 5);
    expect(s.edits[1].seconds).toBe(12);
    expect(s.edits[2].removed).toEqual(['बबलू']);
    expect(scriptGuide()).toContain(SAMPLE_SPOOF);
  });

  it('reads the gangster spoof sample: the four new places, night scenes and the long-spoof looks', () => {
    const s = parseComedyScript(SAMPLE_GANG);
    expect(s.warnings).toEqual([]);
    expect(s.scenes.length).toBe(4);
    expect(s.scenes.map((sc) => placeKind(sc.background ?? sc.headline))).toEqual(['campfire', 'party', 'showroom', 'jungle']);
    expect(s.scenes.map((sc) => isNight(`${sc.headline} ${sc.mood ?? ''}`))).toEqual([true, true, false, false]);
    const gestures = s.scenes.flatMap((sc) => sc.lines!.map((l) => l.gesture));
    for (const g of ['drive-jeep', 'fly-helicopter']) expect(gestures).toContain(g);
    expect(scriptGuide()).toContain(SAMPLE_GANG);
    for (const tag of ['[fade_in]', '[fade_out]', '[crowd]', '[firelight]', 'car showroom', '"seconds"']) expect(scriptGuide()).toContain(tag);
  });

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
[Mummy]: (angry, slap) Come here!
[MEME]: shocked_face | What?!`);
    expect(s.scenes[0].lines!.map((l) => l.text)).toEqual(['Pappu! [rimshot]', 'Come here! [crash] [meme: What?!]']);
    expect(s.cast[0].role).toBe('woman');
  });

  it('reads run, running and bhaag as the run stunt, which brings its own whoosh', () => {
    const s = parseComedyScript(`[CAST]: Mummy | mother
[Mummy]: (angry, run) Come here!
[Mummy]: (bhaag) Ruk!`);
    expect(s.scenes[0].lines!.map((l) => [l.gesture, l.text])).toEqual([['run', 'Come here!'], ['run', 'Ruk!']]);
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

  it('writes a 2D and a 3D template, and sets the style line of a script', () => {
    const two = scriptGuide('2d');
    const three = scriptGuide('3d');
    expect(two.split('\n')[0]).toBe(three.split('\n')[0]);
    expect(two).toContain('THIS IS THE 2D TEMPLATE');
    expect(three).toContain('THIS IS THE 3D TEMPLATE');
    expect(three).toContain('Write a funny 3D cartoon script');
    expect(three).toContain('[STYLE]: 3D');
    for (const g of [two, three]) {
      expect(g).toContain('MAKING A SCRIPT FROM ONE OF YOUR OWN VIDEOS');
      expect(g).toContain('open shirt');
    }
    expect(withStyleLine('[TITLE]: T\n[STYLE]: 2D\n[SCENE]: x', '3d')).toBe('[TITLE]: T\n[STYLE]: 3D\n[SCENE]: x');
    expect(withStyleLine('[TITLE]: T\n[SCENE]: x', '3d')).toBe('[TITLE]: T\n[STYLE]: 3D\n[SCENE]: x');
    expect(withStyleLine('[SCENE]: x', '2d')).toBe('[STYLE]: 2D\n[SCENE]: x');
    expect(parseComedyScript(withStyleLine('[TITLE]: T\n[SCENE]: x\n[A]: hi', '3d')).style).toBe('3d');
  });
});
