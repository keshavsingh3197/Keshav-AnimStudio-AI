import {
  MIN_LINE_SECONDS, MovieSceneInput, SceneEdit, checkMovie, cutDip, describeEdits, devotionalSfxFor, diffLines, editedStage, facingTurn,
  gestureFor, lineTimes, matchBackdrop, matchPuppet, movieLength, placeSize, placeX, planMovie, sceneAt, sceneLines, sceneStage, silencesIn,
  undoEdit, poseHeldAt, stageSide, spokenTimes, geminiVoiceFor, geminiPrompts, dragPlace, placeY, placeDepth, placeYaw,
} from './story-movie';

const puppets = [
  { id: 'p-shiv', name: 'Lord Shiva (Mahadev)', aliases: ['Shiv', 'Shiva', 'Bholenath'] },
  { id: 'p-hanu', name: 'Bhakt Hanuman', aliases: ['Bajrangbali'] },
  { id: 'p-ram', name: 'Shri Ram', aliases: ['Rama'] },
];

const scene = (over: Partial<MovieSceneInput> = {}): MovieSceneInput => ({
  number: 1, headline: 'Kailash', narration: 'The story begins.', estimatedSeconds: 6, ...over,
});

describe('story → live 2D movie', () => {
  it('casts each story character to the Vault puppet named for them, and nobody for the narrator', () => {
    expect(matchPuppet('Shiva', puppets)).toBe('p-shiv');
    expect(matchPuppet('Hanuman', puppets)).toBe('p-hanu');
    expect(matchPuppet('shri  rām', puppets)).toBe('p-ram');
    expect(matchPuppet('Ravana', puppets)).toBeNull();
    expect(matchPuppet('narrator', puppets)).toBeNull();
    // An honorific alone is no match: "Shri Krishna" is not played by "Shri Ram".
    expect(matchPuppet('Shri Krishna', puppets)).toBeNull();
  });

  it('casts a name written in Devanagari to the puppet named in Latin letters', async () => {
    const { skeleton } = await import('./story-movie');
    const gods = [...puppets, { id: 'p-krishna', name: 'Shri Krishna', aliases: ['Krishna', 'Kanha'] }, { id: 'p-arjun', name: 'Arjun', aliases: [] }];
    expect(skeleton('श्रीकृष्ण')).toBe(skeleton('shrikrishna'));
    expect(matchPuppet('श्रीकृष्ण', gods)).toBe('p-krishna');
    expect(matchPuppet('अर्जुन', gods)).toBe('p-arjun');
    expect(matchPuppet('हनुमान', gods)).toBe('p-hanu');
    expect(matchPuppet('रावण', gods)).toBeNull();
  });

  it('stages who is seen, then who speaks, left to right, without the narrator or anyone with no puppet', () => {
    const s = scene({
      onScreen: ['Ram'],
      lines: [
        { speaker: 'narrator', text: 'At dawn...' },
        { speaker: 'Hanuman', text: 'Prabhu!' },
        { speaker: 'Ravana', text: 'Ha!' },
        { speaker: 'Ram', text: 'Go.' },
      ],
    });
    const has = (n: string) => matchPuppet(n, puppets) !== null;
    expect(sceneStage(s, has)).toEqual(['Ram', 'Hanuman']);
  });

  it('reads a scene with no lines as the narrator saying all of it', () => {
    expect(sceneLines(scene())).toEqual([{ speaker: 'narrator', text: 'The story begins.', emotion: 'neutral', gesture: 'explain' }]);
    expect(sceneLines(scene({ narration: '  ' }))).toEqual([]);
  });

  it('turns how a line is said into a gesture', () => {
    expect(gestureFor('angry')).toBe('angry');
    expect(gestureFor('laughing')).toBe('laugh');
    expect(gestureFor('something-new')).toBe('explain');
  });

  it('shares a scene\'s time out by line length, then moves each cut to the nearest silence', () => {
    const plain = lineTimes(['aaaa', 'aaaa'], 8);
    expect(plain).toEqual([{ start: 0, end: 4 }, { start: 4, end: 8 }]);
    const snapped = lineTimes(['aaaa', 'aaaa'], 8, [{ start: 4.4, end: 4.8 }]);
    expect(snapped[0].end).toBeCloseTo(4.6, 6);
    expect(snapped[1].start).toBeCloseTo(4.6, 6);
    // A silence far from the cut is not used.
    expect(lineTimes(['aaaa', 'aaaa'], 8, [{ start: 7, end: 7.4 }])[0].end).toBe(4);
    expect(lineTimes([], 8)).toEqual([]);
  });

  it('finds the quiet stretches in a loudness track', () => {
    const loud = Array(20).fill(1);
    const rms = [...loud, ...Array(10).fill(0.01), ...loud];
    const s = silencesIn(rms, 0.05);
    expect(s).toHaveLength(1);
    expect(s[0].start).toBeCloseTo(1, 6);
    expect(s[0].end).toBeCloseTo(1.5, 6);
    expect(silencesIn([], 0.05)).toEqual([]);
  });

  it('plans the movie: scenes back to back, stage ids, lines said to the last speaker, narrator off stage', () => {
    const scenes = [
      scene({ number: 1, audioSeconds: 6, lines: [{ speaker: 'narrator', text: 'abc' }, { speaker: 'Ram', text: 'abc' }, { speaker: 'Hanuman', text: 'abc', emotion: 'Happy' }] }),
      scene({ number: 2, estimatedSeconds: 4 }),
    ];
    const has = (n: string) => matchPuppet(n, puppets) !== null;
    const movie = planMovie(scenes, has, (s) => s.audioSeconds ?? s.estimatedSeconds);
    expect(movie.map((m) => [m.start, m.duration])).toEqual([[0, 6], [6, 4]]);
    expect(movie[0].stage).toEqual(['Ram', 'Hanuman']);
    const [n, r, h] = movie[0].timeline.lines.map((l) => l.line);
    expect(n.speaker).toBe(0);
    expect(r.speaker).toBe(1);
    expect(h).toEqual(expect.objectContaining({ speaker: 2, to: 1, emotion: 'happy', gesture: 'laugh' }));
    expect(movieLength(movie)).toBe(10);
    expect(sceneAt(movie, 7)).toEqual(expect.objectContaining({ index: 1, local: 1 }));
    expect(sceneAt(movie, 99)?.index).toBe(1);
  });

  it('dips through black only around a cut', () => {
    const movie = planMovie([scene({ estimatedSeconds: 4 }), scene({ number: 2, estimatedSeconds: 4 })], () => false, (s) => s.estimatedSeconds);
    expect(cutDip(movie, 4)).toBe(1);
    expect(cutDip(movie, 2)).toBe(0);
  });

  it('marks devotional scenes with the sound they call for, never the same twice in a row', () => {
    expect(devotionalSfxFor(scene({ headline: 'Mahadev on Kailash' }))).toBe('damaru');
    expect(devotionalSfxFor(scene({ headline: 'मंदिर में', narration: '' }))).toBe('bell');
    expect(devotionalSfxFor(scene({ headline: 'A quiet walk', narration: 'He walked home.' }))).toBeNull();
    const temple = scene({ headline: 'At the temple' });
    const movie = planMovie([temple, { ...temple, number: 2 }, scene({ number: 3, headline: 'Arjuna blows his conch' })], () => false, () => 3, undefined, true);
    expect(movie.map((m) => m.sfx)).toEqual(['bell', null, 'shankh']);
    // The same sound again after a scene without it is kept.
    const again = planMovie([temple, scene({ number: 2, headline: 'A quiet walk', narration: 'He walked.' }), { ...temple, number: 3 }], () => false, () => 3, undefined, true);
    expect(again.map((m) => m.sfx)).toEqual(['bell', null, 'bell']);
    // Not a devotional story: no sounds added.
    expect(planMovie([temple], () => false, () => 3).map((m) => m.sfx)).toEqual([null]);
  });

  it('picks the Vault background that shares words with where the scene happens', () => {
    const bgs = [
      { assetId: 'a', name: 'Golu Living Room', settingTag: 'LivingRoom' },
      { assetId: 'b', name: 'Temple courtyard at dawn', settingTag: null },
    ];
    expect(matchBackdrop('An old temple courtyard', bgs)?.assetId).toBe('b');
    expect(matchBackdrop('living room', bgs)?.assetId).toBe('a');
    expect(matchBackdrop('a forest', bgs)).toBeNull();
    expect(matchBackdrop(null, bgs)).toBeNull();
  });

  it('takes your scene length and line times over the planned ones, kept inside the scene', () => {
    const s = scene({ lines: [{ speaker: 'Ram', text: 'One two three' }, { speaker: 'Ram', text: 'Four five six' }] });
    const edited = planMovie([s, scene({ number: 2 })], () => true, () => 6, undefined, false, (x) => x.number === 1
      ? { seconds: 9, times: { 0: { start: 0.5, end: 2 }, 1: { start: 8.9, end: 20 } } }
      : null);
    expect(edited.map((m) => [m.start, m.duration])).toEqual([[0, 9], [9, 6]]);
    const [a, b] = edited[0].timeline.lines;
    expect([a.start, a.end]).toEqual([0.5, 2]);
    // Pulled back so the line still has a moment to be said, and ends with the scene.
    expect([b.start, b.end]).toEqual([9 - MIN_LINE_SECONDS, 9]);
    expect(placeX({ x: 1.4 })).toBe(1);
    expect(placeX({})).toBeNull();
    expect(placeSize({ size: 9 })).toBe(1.5);
  });

  it('keeps a scene whose length you set exactly that long, so a script timed to a video does not drift', () => {
    const closing = scene({ lines: [{ speaker: 'Narrator', text: 'And that is that [rimshot] [fade_out]' }] });
    const free = planMovie([closing, scene({ number: 2 })], () => true, () => 6);
    // Left to itself the scene waits for its closing effect, so everything after it starts late...
    expect(free[0].duration).toBeGreaterThan(6);
    expect(free[1].start).toBe(free[0].duration);
    // ...but a length you set is kept: the effect still sounding at the cut is cut by it.
    const pinned = planMovie([closing, scene({ number: 2 })], () => true, () => 6, undefined, false, (x) => (x.number === 1 ? { seconds: 6 } : null));
    expect(pinned.map((m) => [m.start, m.duration])).toEqual([[0, 6], [6, 6]]);
    expect(movieLength(pinned)).toBe(12);
    expect(pinned[0].fx.map((c) => c.fx)).toEqual(['rimshot']);
    expect(pinned[0].looks?.map((c) => c.look)).toEqual(['fade-out']);
  });

  it('sends a moving action to the side of the stage the script names, and keeps an opened lorry open to the end of the scene', () => {
    const s = scene({ onScreen: ['Ram', 'Hanuman'], lines: [
      { speaker: 'Ram', text: 'Dekho! [truck_open]', gesture: 'walk', target: 'right' },
      { speaker: 'Hanuman', text: 'Jai', target: 'Ram' },
      { speaker: 'Ram', text: 'Chalo', gesture: 'walk', target: 'बाएँ' },
    ] });
    const [m] = planMovie([s], () => true, () => 12);
    expect(m.timeline.lines.map((l) => l.line.heading ?? null)).toEqual([1, null, -1]);
    expect(m.timeline.lines[0].line.gesture).toBe('walk');
    // A side is not a partner: whom the line is said to is still worked out as before.
    expect(m.timeline.lines[1].line.to).toBe(1);
    const lorry = m.looks!.find((l) => l.look === 'truck-open')!;
    expect(lorry.at).toBeLessThanOrEqual(m.timeline.lines[0].end);
    expect(lorry.until).toBe(m.duration);
    expect([stageSide('right'), stageSide('Left'), stageSide('Ram'), stageSide(null)]).toEqual([1, -1, null, null]);
  });

  it('says once that the whole movie is silent, and scene by scene when only some of it is', () => {
    const movie = planMovie([1, 2, 3, 4].map((number) => scene({ number })), () => true, () => 6);
    const check = (heard: (n: number) => boolean) => checkMovie({
      people: [], speakers: [], cast: () => 'ok', voiceOf: () => 'divine', movie, heard, backdrop: () => true, places: () => ({}),
    }).filter((i) => i.step === 'voices');
    expect(check(() => false)).toEqual([{ level: 'problem', step: 'voices', scene: null, text: "All 4 scenes are silent: record their lines or build the story's voice." }]);
    expect(check((n) => n > 2).map((i) => i.scene)).toEqual([1, 2]);
    expect(check(() => true)).toEqual([]);
  });

  it('does not call a wordless music beat under another line an overlap, but does two spoken lines', () => {
    const over = (second: string) => {
      const s = scene({ lines: [{ speaker: 'Narrator', text: 'In a world' }, { speaker: 'Narrator', text: second }] });
      const movie = planMovie([s], () => true, () => 6, undefined, false, () => ({ times: { 0: { start: 0, end: 4 }, 1: { start: 0, end: 4 } } }));
      return checkMovie({ people: [], speakers: [], cast: () => 'ok', voiceOf: () => 'divine', movie, heard: () => true, backdrop: () => true, places: () => ({}) })
        .filter((i) => i.step === 'edit').map((i) => i.text);
    };
    expect(over('♪')).toEqual([]);
    expect(over('of cartoons')).toEqual(['Scene 1, line 2 starts before line 1 ends.']);
  });

  it('lists what would spoil the movie, each with the step that fixes it', () => {
    const s = scene({ onScreen: ['Ram', 'Hanuman'], lines: [{ speaker: 'Ram', text: 'Hello there' }, { speaker: 'Hanuman', text: 'Jai' }] });
    const movie = planMovie([s], () => true, () => 6, undefined, false, () => ({ times: { 1: { start: 0, end: 0.1 } } }));
    const issues = checkMovie({
      people: ['Ram', 'Hanuman', 'Ravana'],
      speakers: ['Ram', 'Hanuman'],
      cast: (n) => (n === 'Ravana' ? 'missing' : n === 'Hanuman' ? 'no-picture' : 'ok'),
      voiceOf: (n) => (n === 'Ram' ? 'divine' : null),
      movie,
      heard: () => false,
      backdrop: () => true,
      places: () => ({ ram: { x: 0.5 }, hanuman: { x: 0.52 } }),
    });
    expect(issues.map((i) => [i.level, i.step])).toEqual([
      ['problem', 'characters'], ['problem', 'characters'], ['note', 'voices'], ['problem', 'voices'],
      ['problem', 'edit'], ['note', 'edit'],
    ]);
    expect(issues[1].text).toContain('Ravana');
    expect(issues[5].text).toContain('same spot');
  });

  it('plays effect tags inside their line, adds the effect picked for a line, and notes tags it does not know', () => {
    const s = scene({ onScreen: [], lines: [{ speaker: 'Narrator', text: 'Pow [crash] here [kaboom]' }, { speaker: 'Narrator', text: 'And then' }] });
    const [m] = planMovie([s], () => true, () => 6, undefined, false, () => ({ lineFx: { 1: 'rimshot' } }));
    const [first, second] = m.timeline.lines;
    expect(first.line.text).toBe('Pow here [kaboom]');
    expect(m.fx.map((c) => c.fx)).toEqual(['crash', 'rimshot']);
    expect(m.fx[0].at).toBeGreaterThan(first.start);
    expect(m.fx[0].at).toBeLessThan(first.end);
    expect(m.fx[1].at).toBeCloseTo(second.end - 0.1, 5);
    const issues = checkMovie({
      people: [], speakers: [], cast: () => 'ok', voiceOf: () => null, movie: [m],
      heard: () => true, backdrop: () => true, places: () => ({}),
    });
    expect(issues.map((i) => i.text)).toEqual([expect.stringContaining('[kaboom]')]);
  });

  it('says when a scene set to turn 360° has no picture to turn', () => {
    const movie = planMovie([scene({ onScreen: [], lines: [{ speaker: 'Narrator', text: 'Once upon a time' }] })], () => true, () => 6);
    const issues = checkMovie({
      people: [], speakers: [], cast: () => 'ok', voiceOf: () => null, movie,
      heard: () => true, backdrop: () => false, turns: () => true, places: () => ({}),
    });
    expect(issues.map((i) => [i.level, i.step])).toEqual([['note', 'scenes']]);
    expect(issues[0].text).toContain('360°');
  });
});

describe('your changes', () => {
  const has = () => true;

  it('plans action partners and synchronized default sounds without duplicating an explicit effect', () => {
    const input = scene({ onScreen: ['Shiv', 'Ram'], lines: [
      { speaker: 'Shiv', text: 'Missed!', gesture: 'pretend-kick', target: 'Ram' },
      { speaker: 'Ram', text: 'Vroom! [honk]', gesture: 'drive-car' },
    ] });
    const [m] = planMovie([input], has, () => 8);
    expect(m.timeline.lines[0].line.to).toBe(2);
    expect(m.fx.map((f) => f.fx)).toEqual(['whoosh', 'scream', 'boing', 'honk']);
    const [edited] = planMovie([input], has, () => 8, undefined, false, () => ({
      lineActs: { 0: { gesture: 'pretend-punch', target: 'Ram' } }, times: { 0: { start: 2, end: 6 } },
    }));
    expect(edited.fx.find((f) => f.fx === 'boing')!.at).toBe(4);
    expect(describeEdits({ 1: { lineActs: { 0: { target: 'Ram' } } } })[0].label).toContain('partner Ram');
  });

  it('drags from the grab point in both directions without snapping the feet to the pointer', () => {
    expect(dragPlace({ x: 0.3, y: 0.9 }, 0.1, -0.25)).toEqual({ x: 0.4, y: 0.65 });
    expect(dragPlace({ x: 0.3, y: 0.9 }, -1, 1)).toEqual({ x: 0, y: 1 });
  });

  it('restores and describes height, depth and rotation with finite bounds and undo', () => {
    expect(placeY({ y: 2 })).toBe(1);
    expect(placeY({ y: NaN })).toBeNull();
    expect(placeDepth({ depth: -1 })).toBe(0);
    expect(placeDepth({ depth: Infinity })).toBe(0.5);
    expect(placeYaw({ yaw: 360 })).toBe(360);
    expect(placeYaw({ yaw: NaN })).toBeNull();
    const edit: SceneEdit = JSON.parse(JSON.stringify({ places: { chintu: { y: 0.65, depth: 0.8, yaw: 180 } } }));
    expect(describeEdits({ 1: edit })[0].label).toBe('chintu: feet 65% down, depth 80% (near to far), turned 180°');
    expect(describeEdits({ 1: undoEdit(edit, 'place:chintu') })).toEqual([]);
  });

  it('takes characters off the stage and puts others on, at most four', () => {
    expect(editedStage(['Chintu', 'Mummy'], { removed: ['chintu'], added: ['Papa', 'mummy'] }, has)).toEqual(['Mummy', 'Papa']);
    expect(editedStage(['A', 'B', 'C'], { added: ['D', 'E'] }, has)).toEqual(['A', 'B', 'C', 'D']);
    expect(editedStage(['A'], { added: ['Ghost'] }, (n) => n !== 'Ghost')).toEqual(['A']);
  });

  it('plans a scene without the character you took off, their line still heard', () => {
    const [m] = planMovie([scene({ onScreen: ['Shiv', 'Ram'], lines: [{ speaker: 'Shiv', text: 'Om', emotion: null }] })], has, () => 4, () => [], false, () => ({ removed: ['shiv'] }));
    expect(m.stage).toEqual(['Ram']);
    expect(m.timeline.lines.length).toBe(1);
  });

  it('describes each change and undoes one at a time', () => {
    const edit = { seconds: 6, places: { chintu: { x: 0.25, face: 'left' as const } }, removed: ['mummy'], lineFx: { 0: 'boing' as const } };
    const changes = describeEdits({ 2: edit }, (k) => k.toUpperCase());
    expect(changes.map((c) => c.label)).toEqual([
      'Length set to 6 s', 'CHINTU: moved to 25% across, faces left', 'MUMMY taken off the stage', 'Line 1 ends with boing',
    ]);
    expect(changes.every((c) => c.scene === 2)).toBe(true);
    let left = edit as SceneEdit;
    for (const c of changes) left = undoEdit(left, c.key);
    expect(describeEdits({ 2: left })).toEqual([]);
  });

  it('turns a facing into the stage turn', () => {
    expect([facingTurn('left'), facingTurn('front'), facingTurn('right'), facingTurn(null)]).toEqual([-0.9, 0, 0.9, null]);
  });

  it('holds a pose only for the time you set, or the whole scene', () => {
    expect(poseHeldAt({}, 0)).toBe(true);
    expect(poseHeldAt({}, 99)).toBe(true);
    const held = { mood: 'angry' as const, from: 2, to: 4 };
    expect([1.9, 2, 3.9, 4].map((t) => poseHeldAt(held, t))).toEqual([false, true, true, false]);
    expect(poseHeldAt({ from: 3 }, 10)).toBe(true);
    expect(poseHeldAt({ to: 3 }, 0)).toBe(true);
    expect(describeEdits({ 1: { places: { chintu: { mood: 'angry', from: 2, to: 4 } } } })[0].label).toContain('held 2.0–4.0 s');
  });

  it('times lines to their real voices, one after another, and lengthens the scene to fit', () => {
    expect(spokenTimes(['a', 'b'], 4, [null, null])).toBeNull();
    const fit = spokenTimes(['aaaa', 'bbbb'], 4, [3, null], 0.25)!;
    expect(fit.times[0]).toEqual({ start: 0, end: 3 });
    expect(fit.times[1].start).toBeCloseTo(3.25);
    expect(fit.times[1].end).toBeGreaterThan(fit.times[1].start);
    expect(fit.seconds).toBeCloseTo(fit.times[1].end + 0.25);
    const lines = [{ speaker: 'Shiv', text: 'Om', emotion: null }, { speaker: 'Shiv', text: 'Hara', emotion: null }];
    const [m] = planMovie([scene({ onScreen: ['Shiv'], lines })], has, () => 2, () => [], false, () => null, (_s, i) => (i === 0 ? 5 : 1));
    expect(m.timeline.lines[0].end).toBe(5);
    expect(m.timeline.lines[1].start).toBeCloseTo(5.25);
    expect(m.duration).toBeGreaterThanOrEqual(6.25);
    // A length you set yourself wins.
    const [set] = planMovie([scene({ onScreen: ['Shiv'], lines })], has, () => 2, () => [], false, () => ({ seconds: 3 }), () => 5);
    expect(set.duration).toBe(3);
  });

  it('gives each kind of voice a Gemini voice that suits it', () => {
    expect(geminiVoiceFor('child')).toBe('Leda');
    expect(geminiVoiceFor('woman')).toBe('Kore');
    expect(geminiVoiceFor('elder')).toBe('Algenib');
    expect(geminiVoiceFor(null)).toBe('Puck');
  });

  it('asks Gemini to read a Hindi line aloud, in its mood first and plainly as the fallback', () => {
    expect(geminiPrompts('समोसा मस्त है!', 'excited')).toEqual([
      'Read aloud in Hindi, excitedly: समोसा मस्त है!',
      'Read aloud in Hindi: समोसा मस्त है!',
    ]);
    expect(geminiPrompts('Samosa mast hai!', 'calm')).toEqual(['Read aloud: Samosa mast hai!']);
  });

  it('acts a line the way you set and pops up your word with its effect', () => {
    const lines = [{ speaker: 'Shiv', text: 'Om', emotion: 'calm' }, { speaker: 'Shiv', text: 'Hara', emotion: 'calm', gesture: 'nod' }];
    const edit: SceneEdit = { lineActs: { 0: { emotion: 'angry' }, 1: { gesture: 'clap' } }, lineFx: { 1: 'meme' }, lineWords: { 1: 'BRUH' } };
    const [m] = planMovie([scene({ onScreen: ['Shiv'], lines })], has, () => 4, () => [], false, () => edit);
    expect(m.timeline.lines.map((l) => [l.line.emotion, l.line.gesture])).toEqual([['angry', gestureFor('angry')], ['calm', 'clap']]);
    expect(m.fx).toEqual([expect.objectContaining({ fx: 'meme', word: 'BRUH' })]);
    // The meme on the last line plays out (2.2 s) after the 4 s scene would have ended.
    expect(m.duration).toBeCloseTo(m.fx[0].at + 2.2, 5);
    expect(m.duration).toBeGreaterThan(4);
  });

  it('lists and undoes a face, posed arms, a line acted, a word and the music', () => {
    const edit: SceneEdit = {
      places: { chintu: { mood: 'angry', arms: { left: { up: 1, bend: 0 } } } },
      lineActs: { 0: { emotion: 'sad', gesture: 'shrug' } }, lineWords: { 0: 'WOW' }, music: 'chase',
    };
    const changes = describeEdits({ 1: edit });
    expect(changes.map((c) => c.label)).toEqual([
      'chintu: looks angry, arms posed', 'Line 1: said sad, action shrug', 'Line 1 pops up “WOW”', 'Music: chase',
    ]);
    let left = edit;
    for (const c of changes) left = undoEdit(left, c.key);
    expect(describeEdits({ 1: left })).toEqual([]);
  });

  it('compares two scripts line by line', () => {
    expect(diffLines('a\nb\nc', 'a\nB\nc\nd')).toEqual([
      { op: 'same', text: 'a' }, { op: 'removed', text: 'b' }, { op: 'added', text: 'B' }, { op: 'same', text: 'c' }, { op: 'added', text: 'd' },
    ]);
    expect(diffLines('x\r\ny', 'x\ny').every((d) => d.op === 'same')).toBe(true);
  });
});
