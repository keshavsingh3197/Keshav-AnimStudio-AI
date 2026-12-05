import {
  autoFixStoryPack, backgroundPrompts, buildPackPrompt, buildPackTemplate, characterPrompts, episodeFiles, memeCaption,
  PackCharacter, PackLibrary, PackMeme, PackSettings, parseStoryPack, readSingleStory, readStoryFile, reviewStoryPack, StoryPack, STORY_PACK_KIND,
  STORY_PACK_MAX_EPISODES,
} from './story-pack';
import { STORY_FILE_MAX_BYTES } from './story-agent.utils';
import { StoryExportFile } from '../../core/models/story-agent.models';

const settings = (fields: Partial<PackSettings> = {}): PackSettings => ({
  title: 'Dummy Series', idea: 'Two friends argue about a kite.', genreId: 'funny', language: 'en', style: '2D', format: 'Vertical',
  voicing: 'CharactersOnly', episodes: 2, scenesPerEpisode: 4, secondsPerEpisode: 40, funnyEndings: 'mid-and-end',
  visuals: 'UploadsOnly', ...fields,
});
const cast: PackCharacter[] = [
  { name: 'Anu', gender: 'female', age: 'child', look: 'red scarf' },
  { name: 'Bobo', gender: 'male', age: 'adult', look: 'round glasses' },
];
const memes: PackMeme[] = [{ id: 'm1', name: 'Shocked Face', tags: ['wow'] }];
const library: PackLibrary = { characters: ['anu'], memes: [{ id: 'lib1', name: 'shocked_face', tags: ['wow'] }] };

/** A well-formed two-scene episode; tests pass their own scenes when they need something else. */
const episode = (scenes: unknown[] = [
  {
    headline: 'Kite', narration: 'Hello there. Hi!',
    lines: [{ speaker: 'Anu', text: 'Hello there.', emotion: 'happy' }, { speaker: 'Bobo', text: 'Hi!' }],
    background: 'a park', characters: ['Anu', 'Bobo'], camera: 'zoomIn', transition: 'fade',
  },
  { headline: 'Wind', narration: 'It flew.', lines: [{ speaker: 'Anu', text: 'It flew.' }], background: 'sky' },
]) => ({
  kind: 'animstudio-story', version: 1, exportedAtUtc: '2026-01-01T00:00:00.000Z',
  story: { title: 'Ep', genreId: 'funny' }, script: { title: 'Ep One', scenes } as Record<string, unknown> & { scenes: unknown[] },
});
const pack = (fields: Record<string, unknown> = {}) => ({ kind: STORY_PACK_KIND, version: 1, title: 'P', episodes: [episode()], ...fields });
const parse = (value: unknown) => parseStoryPack(JSON.stringify(value));
const scriptOf = (file: StoryExportFile) => {
  if (!file.script) throw new Error('episode has no script');
  return file.script;
};
const scenesOf = (p: StoryPack, e = 0) => scriptOf(p.episodes[e]).scenes as Record<string, unknown>[];

describe('buildPackTemplate', () => {
  it('makes one episode per requested episode and carries the cast and memes', () => {
    const t = buildPackTemplate(settings(), cast, memes);
    expect(t.kind).toBe(STORY_PACK_KIND);
    expect(t.episodes).toHaveLength(2);
    expect(t.characters.map(c => c.name)).toEqual(['Anu', 'Bobo']);
    expect(t.memes).toEqual([{ id: 'm1', name: 'Shocked Face' }]);
  });

  it('clamps the episode count between 1 and the maximum', () => {
    expect(buildPackTemplate(settings({ episodes: 0 }), cast, memes).episodes).toHaveLength(1);
    expect(buildPackTemplate(settings({ episodes: 99 }), cast, memes).episodes).toHaveLength(STORY_PACK_MAX_EPISODES);
  });

  it('falls back to placeholder names and title when nothing is chosen', () => {
    const t = buildPackTemplate(settings({ title: '   ' }), [], []);
    expect(t.title).toBe('SERIES TITLE');
    const first = scenesOf(t)[0] as { lines: { speaker: string }[] };
    expect(first.lines.map(l => l.speaker)).toEqual(['CHARACTER_1', 'CHARACTER_2']);
  });

  it('maps 2D/3D to the art style and only asks for an English title in Hindi', () => {
    const t2 = buildPackTemplate(settings({ style: '2D' }), cast, memes).episodes[0];
    const t3 = buildPackTemplate(settings({ style: '3D', language: 'hi' }), cast, memes).episodes[0];
    expect((t2.story['options'] as { artStyle: string }).artStyle).toBe('Cartoon');
    expect((t3.story['options'] as { artStyle: string }).artStyle).toBe('Cartoon3D');
    expect(scriptOf(t2)['titleEnglish']).toBeNull();
    expect(scriptOf(t3)['titleEnglish']).toBe('EPISODE 1 TITLE IN ENGLISH');
  });

  it('puts funny endings only where the rule asks', () => {
    const endings = (rule: PackSettings['funnyEndings']) =>
      scenesOf(buildPackTemplate(settings({ funnyEndings: rule }), cast, memes)).map(s => s['funnyEnding'] !== null);
    expect(endings('none')).toEqual([false, false]);
    expect(endings('episode-end')).toEqual([false, true]);
    expect(endings('every-scene')).toEqual([true, true]);
    expect(endings('mid-and-end')).toEqual([false, true, true]);
  });
});

describe('buildPackPrompt', () => {
  it('names the cast, memes and allowed values, and embeds a template that parses back', () => {
    const prompt = buildPackPrompt(settings(), cast, memes);
    expect(prompt).toContain('- Anu, female, child: red scarf');
    expect(prompt).toContain('- "Shocked Face"');
    expect(prompt).toContain('zoomIn');
    expect(prompt).toContain('Write exactly 2 episode(s)');
    expect(parseStoryPack(prompt).episodes).toHaveLength(2);
  });

  it('tells the writer to invent characters when none are chosen, and adds comedy craft only for the funny genre', () => {
    expect(buildPackPrompt(settings(), [], [])).toContain('invent the characters');
    expect(buildPackPrompt(settings({ genreId: 'funny' }), cast, memes)).toContain('COMEDY CRAFT');
    expect(buildPackPrompt(settings({ genreId: 'bedtime' }), cast, memes)).not.toContain('COMEDY CRAFT');
  });
});

describe('parseStoryPack round trips', () => {
  it('reads back the template it produced', () => {
    const t = buildPackTemplate(settings(), cast, memes);
    const back = parse(t);
    expect(back.title).toBe(t.title);
    expect(back.characters).toEqual(cast.map(c => ({ name: c.name, gender: c.gender, age: c.age, look: c.look })));
    expect(back.memes).toEqual(t.memes);
    expect(back.episodes.map(e => e.script)).toEqual(t.episodes.map(e => e.script));
    expect(back.episodes.map(e => e.story)).toEqual(t.episodes.map(e => e.story));
  });

  it('keeps Unicode text intact', () => {
    const scenes = [{ headline: 'पतंग', narration: 'अरे बावले 🪁', lines: [{ speaker: 'अनु', text: 'अरे बावले 🪁' }], background: 'छत' }];
    const back = parse(pack({ title: 'कहानी', episodes: [episode(scenes)] }));
    expect(back.title).toBe('कहानी');
    expect(scenesOf(back)[0]['narration']).toBe('अरे बावले 🪁');
  });
});

describe('parseStoryPack tolerating pasted replies', () => {
  it('strips a markdown code fence', () => {
    expect(parseStoryPack('```json\n' + JSON.stringify(pack()) + '\n```').episodes).toHaveLength(1);
  });

  it('finds the JSON object inside surrounding chatter', () => {
    expect(parseStoryPack(`Sure! Here you go:\n${JSON.stringify(pack())}\nHope that helps.`).title).toBe('P');
  });

  it('wraps a single story file as a one-episode pack titled after the story', () => {
    const back = parse(episode());
    expect(back.kind).toBe(STORY_PACK_KIND);
    expect(back.episodes).toHaveLength(1);
    expect(back.title).toBe('Ep');
    expect(back.characters).toEqual([]);
    expect(back.memes).toEqual([]);
  });

  it('defaults the pack title, drops nameless characters and memes, and sanitises character fields', () => {
    const back = parse(pack({
      title: 42,
      characters: [{ name: ' Anu ', gender: 'robot', age: 'elder', look: 5 }, { name: '' }, 'junk', null, ['x']],
      memes: [{ id: 'a', name: 'Wow' }, { id: 'b' }, { name: 'NoId' }, 7],
    }));
    expect(back.title).toBe('Story pack');
    expect(back.characters).toEqual([{ name: 'Anu', gender: null, age: 'elder', look: null }]);
    expect(back.memes).toEqual([{ id: 'a', name: 'Wow' }, { id: '', name: 'NoId' }]);
  });

  it('fills a missing episode version and timestamp but keeps given ones', () => {
    const bare = { story: { title: 'x' }, script: { scenes: [{ narration: 'a' }] } };
    const back = parse(pack({ episodes: [bare, { ...bare, version: 3, exportedAtUtc: 'then' }] }));
    expect(back.episodes[0].version).toBe(1);
    expect(Number.isNaN(Date.parse(back.episodes[0].exportedAtUtc))).toBe(false);
    expect(back.episodes[1].version).toBe(3);
    expect(back.episodes[1].exportedAtUtc).toBe('then');
  });
});

describe('parseStoryPack rejecting bad input', () => {
  it.each([['empty', ''], ['whitespace', '   \n '], ['an empty fence', '```json\n```']])('rejects %s', (_name, input) => {
    expect(() => parseStoryPack(input)).toThrow('Paste the filled template first.');
  });

  it('rejects text with no JSON object', () => {
    expect(() => parseStoryPack('just words')).toThrow('No JSON object');
    expect(() => parseStoryPack('only a } brace { here')).toThrow('No JSON object');
    expect(() => parseStoryPack('[1,2]')).toThrow('No JSON object');
  });

  it('reports malformed JSON with the parser detail', () => {
    expect(() => parseStoryPack('{"kind": ')).toThrow(/not valid JSON/);
    expect(() => parseStoryPack('{broken: true}')).toThrow(/not valid JSON \(/);
  });

  it('rejects an unknown or missing kind', () => {
    expect(() => parse({ ...pack(), kind: 'other' })).toThrow(/"kind" must be/);
    expect(() => parse({ episodes: [] })).toThrow(/"kind" must be/);
  });

  it('rejects a pack with no episodes or too many, and accepts exactly the maximum', () => {
    expect(() => parse(pack({ episodes: [] }))).toThrow('no "episodes"');
    expect(() => parse(pack({ episodes: 'x' }))).toThrow('no "episodes"');
    expect(() => parse(pack({ episodes: Array.from({ length: STORY_PACK_MAX_EPISODES + 1 }, () => episode()) }))).toThrow('at most');
    expect(parse(pack({ episodes: Array.from({ length: STORY_PACK_MAX_EPISODES }, () => episode()) })).episodes).toHaveLength(STORY_PACK_MAX_EPISODES);
  });

  it('names the episode that has no story or no scenes', () => {
    expect(() => parse(pack({ episodes: [episode(), { script: { scenes: [{}] } }] }))).toThrow('Episode 2 has no "story" object.');
    expect(() => parse(pack({ episodes: [{ story: {}, script: { scenes: [] } }] }))).toThrow('Episode 1 has no "script.scenes".');
    expect(() => parse(pack({ episodes: [null] }))).toThrow('Episode 1 has no "story"');
    expect(() => parse({ kind: 'animstudio-story', story: {} })).toThrow('Episode 1 has no "script.scenes"');
  });

  it('rejects oversized input before parsing it', () => {
    const huge = '{"a":"' + 'x'.repeat(STORY_FILE_MAX_BYTES * STORY_PACK_MAX_EPISODES) + '"}';
    expect(() => parseStoryPack(huge)).toThrow('too long');
  });
});

describe('reviewStoryPack', () => {
  const review = (value: unknown, lib: PackLibrary = library) => reviewStoryPack(parse(value), lib);
  const oneEpisode = (scenes: unknown[], extra: Record<string, unknown> = {}) => pack({ episodes: [episode(scenes)], ...extra });

  it('has no warnings for a consistent episode and reads its lines', () => {
    const e = episode();
    e.script['cast'] = [{ name: 'Anu' }, { name: 'Bobo' }];
    const r = review(pack({ episodes: [e] }));
    expect(r.warningCount).toBe(0);
    expect(r.episodes[0].title).toBe('Ep One');
    expect(r.episodes[0].scenes).toHaveLength(2);
    expect(r.episodes[0].scenes[0].lines[0]).toMatchObject({ speaker: 'Anu', emotion: 'happy', known: true, emoji: '😄' });
  });

  it('marks cast members found in the library regardless of case, spaces or underscores', () => {
    const e = episode();
    e.script['cast'] = [{ name: 'A_nu' }, { name: 'Bobo' }];
    const r = review(pack({ episodes: [e] }), { characters: ['ANU'], memes: [] });
    expect(r.episodes[0].cast.map(c => [c.name, c.fromLibrary])).toEqual([['A_nu', true], ['Bobo', false]]);
  });

  it('warns about speakers and on-screen characters missing from the cast', () => {
    const r = review(oneEpisode([
      { narration: 'Hey', lines: [{ speaker: 'Ghost', text: 'Hey' }], characters: ['Wraith'], background: 'x' },
      { narration: 'b', background: 'y' },
    ]));
    const w = r.episodes[0].warnings.join('\n');
    expect(w).toContain('"Ghost" speaks but is not in the cast');
    expect(w).toContain('"Wraith" is on screen');
  });

  it('never warns about the narrator as a speaker', () => {
    const r = review(oneEpisode([
      { narration: 'Once', lines: [{ speaker: 'Narrator', text: 'Once' }], background: 'x' },
      { narration: 'b', background: 'y' },
    ]));
    expect(r.episodes[0].warnings).toEqual([]);
  });

  it('warns when lines and narration differ, ignoring punctuation and case', () => {
    const mismatch = review(oneEpisode([
      { narration: 'Different words', lines: [{ speaker: 'narrator', text: 'Other' }], background: 'x' },
      { narration: 'ok', background: 'y' },
    ]));
    expect(mismatch.episodes[0].warnings.join()).toContain('do not match "narration"');
    const same = review(oneEpisode([
      { narration: 'hello, THERE!', lines: [{ speaker: 'narrator', text: 'Hello there' }], background: 'x' },
      { narration: 'ok', background: 'y' },
    ]));
    expect(same.episodes[0].warnings).toEqual([]);
  });

  it('warns about too few scenes, a missing narration and a missing background', () => {
    const r = review(oneEpisode([{}]));
    const w = r.episodes[0].warnings;
    expect(w).toContain('An episode needs at least 2 scenes.');
    expect(w).toContain('Scene 1 has no "narration", so it will be left out.');
    expect(w).toContain('Scene 1 has no "background" or "imagePrompt".');
    expect(r.episodes[0].scenes[0].headline).toBe('Scene 1');
  });

  it('warns about a genre that is not a creative one', () => {
    const e = episode();
    e.story.genreId = 'scripture';
    expect(review(pack({ episodes: [e] })).episodes[0].warnings.join()).toContain('genreId');
  });

  it('reads a synonym as the app emotion and warns about unknown ones', () => {
    const r = review(oneEpisode([
      {
        narration: 'a b', background: 'x',
        lines: [{ speaker: 'narrator', text: 'a', emotion: ' Joyful ' }, { speaker: 'narrator', text: 'b', emotion: 'zzz' }],
      },
      { narration: 'c', background: 'y' },
    ]));
    const [joy, odd] = r.episodes[0].scenes[0].lines;
    expect(joy).toMatchObject({ emotion: 'happy', known: true });
    expect(odd).toMatchObject({ emotion: 'zzz', known: false, emoji: '' });
    expect(r.episodes[0].warnings.join()).toContain('emotion "zzz"');
  });

  it('warns about unknown camera and transition but accepts "none" and loose spelling', () => {
    const r = review(oneEpisode([
      { narration: 'a', background: 'x', camera: 'ZOOM_IN', transition: 'none' },
      { narration: 'b', background: 'y', camera: 'spin', transition: 'teleport' },
    ]));
    const w = r.episodes[0].warnings.join('\n');
    expect(w).toContain('camera "spin"');
    expect(w).toContain('transition "teleport"');
    expect(w).not.toContain('ZOOM_IN');
    expect(w).not.toContain('"none"');
  });

  it('matches funny-ending memes against library names and tags, clamps seconds and adds the time', () => {
    const r = review(oneEpisode([
      { narration: 'a', background: 'x', funnyEnding: { meme: 'WOW', seconds: 99 } },
      { narration: 'b', background: 'y', funnyEnding: 'Missing Meme' },
    ]));
    const [first, second] = r.episodes[0].scenes;
    expect(first.meme).toMatchObject({ name: 'WOW', found: true, seconds: 4 });
    expect(second.meme).toMatchObject({ name: 'Missing Meme', found: false, seconds: null });
    expect(r.episodes[0].memeCount).toBe(2);
    expect(r.episodes[0].warnings.join()).toContain('"Missing Meme" is not in your meme library');
    expect(second.seconds).toBe(2 + 2);
  });

  it('does not trust the pack\'s own meme list when matching the library', () => {
    const r = review(oneEpisode(
      [{ narration: 'a', background: 'x', funnyEnding: 'Trusted' }, { narration: 'b', background: 'y' }],
      { memes: [{ id: 'z', name: 'Trusted' }] },
    ));
    expect(r.episodes[0].scenes[0].meme?.found).toBe(false);
  });

  it('survives junk scenes and lines without throwing', () => {
    const r = review(oneEpisode([null, 'x', { lines: [null, 3, { text: 5 }], characters: [1, ' ', 'A'] }]));
    expect(r.episodes[0].scenes).toHaveLength(3);
    expect(r.episodes[0].scenes[2].onScreen).toEqual(['A']);
    expect(r.episodes[0].scenes[2].lines).toEqual([expect.objectContaining({ speaker: 'narrator', text: '' })]);
  });

  it('estimates seconds from narration length with a two second floor', () => {
    const r = review(oneEpisode([{ narration: 'one', background: 'x' }, { narration: Array(25).fill('w').join(' '), background: 'y' }]));
    expect(r.episodes[0].scenes[0].seconds).toBe(2);
    expect(r.episodes[0].scenes[1].seconds).toBeCloseTo(10.8);
    expect(r.episodes[0].seconds).toBe(13);
  });

  it('warns about more than eight characters', () => {
    const e = episode();
    e.script['cast'] = Array.from({ length: 9 }, (_, i) => ({ name: `C${i}` }));
    expect(review(pack({ episodes: [e] })).episodes[0].warnings.join()).toContain('9 characters');
  });
});

describe('autoFixStoryPack', () => {
  it('rewrites narration to match the lines and counts it as a fix', () => {
    const p = parse(pack({ episodes: [episode([
      { narration: 'wrong', lines: [{ speaker: 'Anu', text: 'Right' }, { speaker: 'Anu', text: 'now' }], background: 'x' },
      { narration: 'k', background: 'y' },
    ])] }));
    const { pack: fixed, fixes } = autoFixStoryPack(p);
    expect(scenesOf(fixed)[0]['narration']).toBe('Right now');
    expect(fixes).toBeGreaterThanOrEqual(1);
  });

  it('adds speakers from the shared cast with their looks, matching names loosely', () => {
    const p = parse(pack({
      characters: [{ name: 'Anu', look: 'red scarf' }],
      episodes: [episode([{ narration: 'a', lines: [{ speaker: 'a_nu', text: 'a' }], background: 'x' }, { narration: 'b', background: 'y' }])],
    }));
    const { pack: fixed, fixes } = autoFixStoryPack(p);
    expect(scriptOf(fixed.episodes[0])['cast']).toEqual([{ name: 'Anu', gender: null, age: null, look: 'red scarf' }]);
    expect(fixes).toBe(1);
  });

  it('changes nothing and does not mutate the input when the pack is already consistent', () => {
    const p = parse(pack());
    const before = JSON.stringify(p);
    const { pack: fixed, fixes } = autoFixStoryPack(p);
    expect(fixes).toBe(0);
    expect(JSON.stringify(p)).toBe(before);
    expect(fixed.episodes[0]).not.toBe(p.episodes[0]);
  });

  it('leaves narration alone when the lines only differ in punctuation', () => {
    const p = parse(pack({ episodes: [episode([{ narration: 'hello, there', lines: [{ speaker: 'narrator', text: 'Hello there.' }], background: 'x' }])] }));
    expect(autoFixStoryPack(p).fixes).toBe(0);
  });
});

describe('episodeFiles', () => {
  it('folds shared looks into each cast, normalises the version and does not mutate the pack', () => {
    const e = { ...episode(), version: 7, script: { title: 't', cast: [{ name: 'Anu' }], scenes: [{ narration: 'a', lines: [{ speaker: 'Anu', text: 'a' }] }] } };
    const p = parse(pack({ characters: [{ name: 'Anu', look: 'red scarf', age: 'child' }], episodes: [e] }));
    const [file] = episodeFiles(p, { characters: [], memes: [] });
    expect(file.kind).toBe('animstudio-story');
    expect(file.version).toBe(1);
    expect(scriptOf(file)['cast']).toEqual([{ name: 'Anu', gender: null, age: 'child', look: 'red scarf' }]);
    expect(p.episodes[0].version).toBe(7);
  });

  it('gives funny endings their library meme id for string and object endings only when known', () => {
    const p = parse(pack({ episodes: [episode([
      { narration: 'a', funnyEnding: 'Shocked Face' },
      { narration: 'b', funnyEnding: { name: 'SHOCKED-FACE', caption: 'c' } },
      { narration: 'c', funnyEnding: 'Unknown' },
    ])] }));
    const scenes = scriptOf(episodeFiles(p, library)[0]).scenes as { funnyEnding: unknown }[];
    expect(scenes[0].funnyEnding).toEqual({ meme: 'Shocked Face', memeId: 'lib1' });
    expect(scenes[1].funnyEnding).toMatchObject({ memeId: 'lib1' });
    expect(scenes[2].funnyEnding).toBe('Unknown');
  });
});

describe('prompts for outside tools', () => {
  const build = () => parse(pack({
    characters: [{ name: 'Anu', look: 'red scarf', age: 'child', gender: 'female' }],
    episodes: [(() => {
      const e = episode([{ background: 'a park', narration: 'a' }, { imagePrompt: 'a lake', narration: 'b' }, { narration: 'c' }]);
      e.script['cast'] = [{ name: 'ANU' }, { name: 'Bobo', look: 'glasses' }];
      return e;
    })()],
  }));

  it('writes one character sheet paragraph per unique character, preferring the shared cast entry', () => {
    const out = characterPrompts(build(), '3D').split('\n\n');
    expect(out).toHaveLength(2);
    expect(out[0]).toContain('Anu: 3D animated cartoon character sheet of red scarf, child female');
    expect(out[1]).toContain('Bobo: 3D animated cartoon character sheet of glasses');
  });

  it('writes a background prompt for each scene that has a place, numbered by episode and scene', () => {
    const out = backgroundPrompts(build(), '2D', 'Wide');
    expect(out.split('\n\n')).toHaveLength(2);
    expect(out).toContain('E1 S1: flat 2D cartoon background, a park, wide 16:9');
    expect(out).toContain('E1 S2: flat 2D cartoon background, a lake');
    expect(backgroundPrompts(build(), '2D', 'Vertical')).toContain('vertical 9:16');
  });

  it('returns an empty string when there is nothing to describe', () => {
    expect(characterPrompts({ ...build(), characters: [], episodes: [] }, '2D')).toBe('');
    expect(backgroundPrompts({ ...build(), episodes: [] }, '2D', 'Wide')).toBe('');
  });
});

describe('memeCaption', () => {
  it.each([
    ['emotional_damage', 'Emotional damage!'],
    ['  shocked-face ', 'Shocked face!'],
    ['What?', 'What?'],
    ['wow...', 'Wow...'],
    ['अरे', 'अरे!'],
  ])('turns %j into %j', (name, expected) => expect(memeCaption(name)).toBe(expected));

  it('returns null when there is nothing pronounceable', () => {
    expect(memeCaption('')).toBeNull();
    expect(memeCaption('___')).toBeNull();
    expect(memeCaption('!!!')).toBeNull();
  });
});

describe('readSingleStory, the one story import', () => {
  it('reads an exported story file as it is', () => {
    const file = readSingleStory(JSON.stringify(episode()), 'ep.story.json');
    expect(file.kind).toBe('animstudio-story');
    expect(file.story.title).toBe('Ep');
    expect(scriptOf(file).scenes).toHaveLength(2);
  });

  it('accepts a pasted reply with a code fence and chatter around it', () => {
    const file = readSingleStory('Here it is:\n```json\n' + JSON.stringify(episode()) + '\n```');
    expect(scriptOf(file).scenes).toHaveLength(2);
  });

  it('keeps a single story exactly as written, cast and unknown fields included', () => {
    const story = episode();
    story.script['cast'] = [{ name: 'Anu', gender: 'female', voice: 'custom-voice' }];
    story.script['extra'] = 'kept';
    expect(readSingleStory(JSON.stringify(story))).toEqual(story);
  });

  it('accepts a one-episode pack', () => {
    expect(readSingleStory(JSON.stringify(pack())).kind).toBe('animstudio-story');
  });

  it('points a multi-episode pack at the Story Template page', () => {
    expect(() => readSingleStory(JSON.stringify(pack({ episodes: [episode(), episode()] })), 'two.json'))
      .toThrow(/"two\.json" holds 2 episodes\. Import it on the Story Template page/);
  });

  it('says why a story without scenes is not one', () => {
    expect(() => readSingleStory(JSON.stringify(episode([])))).toThrow();
  });

  it('refuses a picked file that is too big before reading it', async () => {
    const big = new File(['x'.repeat(STORY_FILE_MAX_BYTES + 1)], 'big.json');
    await expect(readStoryFile(big)).rejects.toThrow(/too big/);
  });

  it('reads a picked file', async () => {
    const file = await readStoryFile(new File([JSON.stringify(episode())], 'ep.json'));
    expect(file.story.title).toBe('Ep');
  });
});
