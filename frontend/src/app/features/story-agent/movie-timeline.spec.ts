import { movieTimeline, secondBySecond } from './movie-timeline';
import { MovieScene } from './story-movie';

const line = (id: string, speaker: number, text: string, start: number, end: number, emotion = '') => ({
  line: { id, speaker, to: null, text, emotion, gesture: 'none', start, end },
  start,
  end,
});

// Two scenes: a 3-second campfire and a 2-second showroom right after it.
const movie = [
  {
    number: 1, headline: 'campfire', start: 0, duration: 3, stage: ['Raju', 'Bunty'],
    timeline: { duration: 3, lines: [line('a', 1, 'Fire is cold today.', 0, 1.6, 'sad'), line('b', 2, 'Then sit closer!', 1.6, 3)], breaks: [] },
    sfx: null, fx: [{ fx: 'rimshot', at: 2.5, word: null }], unknownFx: [],
    looks: [{ look: 'flicker', at: 0, until: 3, word: null }, { look: 'fade-out', at: 2, until: 3, word: null }],
  },
  {
    number: 2, headline: 'showroom', start: 3, duration: 2, stage: ['Raju'],
    timeline: { duration: 2, lines: [line('c', 1, 'I will buy both cars.', 0.2, 2, 'proud')], breaks: [] },
    sfx: null, fx: [], unknownFx: [], looks: [{ look: 'fade-in', at: 0, until: 1, word: null }],
  },
] as unknown as MovieScene[];

describe('second-by-second timeline', () => {
  it('has an entry for every second, with the scene and the place it is in', () => {
    const seconds = secondBySecond(movie);
    expect(seconds.map((s) => s.t)).toEqual([0, 1, 2, 3, 4]);
    expect(seconds.map((s) => s.scene)).toEqual([1, 1, 1, 2, 2]);
    expect(seconds[3]).toMatchObject({ clock: '0:03', place: 'showroom', sceneTime: 0 });
  });

  it('says who talks in each second, both speakers when a line changes inside it', () => {
    const seconds = secondBySecond(movie);
    expect(seconds[0].speaking.map((p) => p.speaker)).toEqual(['Raju']);
    expect(seconds[1].speaking.map((p) => p.speaker)).toEqual(['Raju', 'Bunty']);
    expect(seconds[1].speaking[0]).toMatchObject({ text: 'Fire is cold today.', emotion: 'sad' });
  });

  it('puts every sound effect in the second it is heard and lists the looks that are on', () => {
    const seconds = secondBySecond(movie);
    expect(seconds[2].soundEffects).toEqual([{ effect: 'rimshot', at: 2.5, word: null }]);
    expect(seconds[1].soundEffects).toEqual([]);
    expect(seconds[2].looks).toEqual(['flicker', 'fade-out']);
    expect(seconds[3].looks).toEqual(['fade-in']);
    expect(seconds[4].looks).toEqual([]);
    expect(seconds[2].note).toContain('sounds: rimshot');
  });

  it('is part of the downloaded timeline', () => {
    const json = movieTimeline({
      title: 'Test', format: 'Wide', style: '2d', letterbox: false, cast: [{ name: 'Raju' }], movie,
      cameraOf: () => 'auto', musicOf: () => null, sceneLooks: () => [],
    });
    expect((json['seconds'] as unknown[]).length).toBe(5);
    expect(json['duration']).toBe(5);
  });

  it('is empty for an empty movie', () => {
    expect(secondBySecond([])).toEqual([]);
  });
});
