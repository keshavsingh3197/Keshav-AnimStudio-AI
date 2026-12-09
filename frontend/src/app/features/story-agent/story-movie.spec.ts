import {
  MovieSceneInput, cutDip, devotionalSfxFor, gestureFor, lineTimes, matchBackdrop, matchPuppet, movieLength, planMovie,
  sceneAt, sceneLines, sceneStage, silencesIn,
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
    expect(sceneLines(scene())).toEqual([{ speaker: 'narrator', text: 'The story begins.', emotion: 'neutral' }]);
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
});
