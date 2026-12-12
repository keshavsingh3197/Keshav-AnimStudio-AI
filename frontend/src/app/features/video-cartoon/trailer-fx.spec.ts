import { activeLooks, cardShowing, flickerLevel, lookCue, newsText, lookFromTag, lookShake, lookZoom, sceneLookCue, wrapCard } from './trailer-fx';

describe('trailer / spoof looks', () => {
  it('reads the tags you would naturally type', () => {
    expect(lookFromTag('ZOOM_IN')).toBe('zoom-in');
    expect(lookFromTag('speed lines')).toBe('speed-lines');
    expect(lookFromTag('paisa')).toBe('money');
    expect(lookFromTag('kaboom')).toBeNull();
  });

  it('reads the fade, night, crowd and firelight tags', () => {
    expect(lookFromTag('fade_in')).toBe('fade-in');
    expect(lookFromTag('fade to black')).toBe('fade-out');
    expect(lookFromTag('raat')).toBe('night');
    expect(lookFromTag('bheed')).toBe('crowd');
    expect(lookFromTag('campfire')).toBe('flicker');
    expect(lookFromTag('breaking news')).toBe('news');
    expect(lookFromTag('bw_flashback')).toBe('mono');
    expect(lookFromTag('steering')).toBe('dashboard');
    expect(newsText('  sp ne truck pakda ')).toBe('SP NE TRUCK PAKDA');
    expect(newsText(null)).toBe('BREAKING NEWS');
  });

  it('fades in for a moment but fades out to the end of its line', () => {
    expect(lookCue('fade-in', 0, 0, 5).until).toBeCloseTo(1, 5);
    expect(lookCue('fade-out', 0.5, 0, 5)).toEqual({ look: 'fade-out', at: 2.5, until: 5, word: null });
  });

  it('flickers firelight between dim and bright without repeating the same value', () => {
    const levels = [0, 0.13, 0.29, 0.41, 0.77].map((t) => flickerLevel(t));
    for (const l of levels) {
      expect(l).toBeGreaterThanOrEqual(0);
      expect(l).toBeLessThanOrEqual(1);
    }
    expect(new Set(levels.map((l) => l.toFixed(3))).size).toBe(levels.length);
  });

  it('starts where the tag is in the line and lasts to its end, at least its own minimum; a burst is only a moment', () => {
    expect(lookCue('fire', 0.5, 2, 6)).toEqual({ look: 'fire', at: 4, until: 6, word: null });
    expect(lookCue('shake', 0, 2, 6).until).toBeCloseTo(2.8, 5);
    // At the very end of a line it still shows for its minimum.
    expect(lookCue('card', 1, 2, 3, 'IN A WORLD').until).toBeCloseTo(5.2, 5);
    expect(sceneLookCue('flashback', 8)).toEqual({ look: 'flashback', at: 0, until: 8, word: null });
  });

  it('punches the camera in fast and holds, and shakes only while a shake shows', () => {
    const cues = [lookCue('zoom-in', 0, 1, 3), lookCue('shake', 0, 2, 3)];
    expect(activeLooks(cues, 0.5)).toEqual([]);
    expect(lookZoom(activeLooks(cues, 1))).toBe(1);
    expect(lookZoom(activeLooks(cues, 1.5))).toBeCloseTo(1.55, 5);
    expect(lookShake(activeLooks(cues, 1.5), 1000)).toEqual({ dx: 0, dy: 0 });
    expect(Math.abs(lookShake(activeLooks(cues, 2.05), 1000).dx)).toBeGreaterThan(0);
    expect(cardShowing(activeLooks(cues, 2.5))).toBe(false);
  });

  it('wraps a title card to the frame', () => {
    expect(wrapCard('IN A WORLD WHERE CHAI IS NEVER ON CREDIT', 14)).toEqual(['IN A WORLD', 'WHERE CHAI IS', 'NEVER ON', 'CREDIT']);
  });

  it('reads the action-spoof looks, and an explosion shakes the picture', () => {
    expect(lookFromTag('dhamaka')).toBe('explosion');
    expect(lookFromTag('heroglow')).toBe('glow');
    expect(lookFromTag('red_tint')).toBe('red-tint');
    expect(lookFromTag('aandhi')).toBe('wind');
    const blast = [lookCue('explosion', 0, 1, 3)];
    expect(Math.abs(lookShake(activeLooks(blast, 1.1), 1000).dx) + Math.abs(lookShake(activeLooks(blast, 1.1), 1000).dy)).toBeGreaterThan(0);
  });
});
