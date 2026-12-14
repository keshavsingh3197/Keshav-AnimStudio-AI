import { GUN_CHECK_LOCK, GUN_CHECK_TICKS, activeLooks, cardShowing, flickerLevel, focusMarks, gunCheckAngle, gunCheckCount, letterboxBar, lookCue, lookFrame, newsText, lookFromTag, lookInfo, lookShake, lookZoom, sceneLookCue, truckDoors, truckSide, truckSpill, wrapCard } from './trailer-fx';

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
    // The news camera's focus scale reads 3 2 1 0 1 2 3, evenly spread, with a plain tick between each pair.
    const marks = focusMarks();
    expect(marks.filter((x) => x.label).map((x) => x.label).join(' ')).toBe('3 2 1 0 1 2 3');
    expect(marks.length).toBe(13);
    expect([marks[0].x, marks[6].x, marks[12].x]).toEqual([-1, 0, 1]);
    expect(focusMarks(99).length).toBe(25);
    // A parked lorry, and the moment it is opened: the doors go first, the load pours after, and it stays open.
    expect([lookFromTag('parked_truck'), lookFromTag('truck_open'), lookFromTag('open lorry')]).toEqual(['truck', 'truck-open', 'truck-open']);
    expect(lookInfo('truck-open').hold).toBe(true);
    expect([truckDoors(0.3), truckDoors(1.4), truckDoors(9)]).toEqual([0, 1, 1]);
    expect(truckSpill(1)).toBe(0);
    expect(truckSpill(2)).toBeGreaterThan(0);
    expect(truckSpill(2)).toBeLessThan(1);
    expect(truckSpill(4)).toBe(1);
    expect([truckSide(null), truckSide(' Left '), truckSide('right')]).toEqual([1, -1, 1]);
    // The camera frame stays clear of the wide-screen bars and of the two caption lines under it.
    expect(lookFrame(1280, 720, false, false)).toEqual({ top: 0, bottom: 0 });
    expect(lookFrame(1280, 720, true, false)).toEqual({ top: letterboxBar(1280, 720), bottom: letterboxBar(1280, 720) });
    const withCaptions = lookFrame(1280, 720, true, true);
    expect(withCaptions.top).toBe(72);
    expect(withCaptions.bottom).toBeGreaterThan(72);
    expect(720 - withCaptions.bottom).toBeLessThanOrEqual(720 * 0.95 - 2 * 32 * 1.3);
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

describe('the revolver close-up', () => {
  it('reads the tags you would naturally type, and shows for as long as its count and the click shut', () => {
    for (const tag of ['gun_check', 'cylinder', 'bullets', 'revolver', 'guncheck']) expect(lookFromTag(tag)).toBe('gun-check');
    expect(lookInfo('gun-check').burst).toBe(true);
    expect(lookInfo('gun-check').seconds).toBeGreaterThan(GUN_CHECK_LOCK);
    expect(GUN_CHECK_LOCK).toBeGreaterThan(GUN_CHECK_TICKS[GUN_CHECK_TICKS.length - 1]);
  });

  it('counts the bullets one by one as the cylinder clicks round, 1/6 to 6/6', () => {
    expect(gunCheckCount(0)).toBe(0);
    GUN_CHECK_TICKS.forEach((t, i) => expect(gunCheckCount(t + 0.001)).toBe(i + 1));
    expect(gunCheckCount(GUN_CHECK_LOCK)).toBe(6);
    expect(gunCheckCount(9)).toBe(6);
  });

  it('turns the cylinder forward a chamber at a time, a full circle by the last click', () => {
    const last = GUN_CHECK_TICKS[GUN_CHECK_TICKS.length - 1];
    let was = gunCheckAngle(0);
    for (let age = 0.01; age <= last; age += 0.01) {
      const now = gunCheckAngle(age);
      expect(now).toBeGreaterThanOrEqual(was - 1e-9);
      was = now;
    }
    expect(gunCheckAngle(last)).toBeCloseTo(Math.PI * 2, 6);
    expect(gunCheckAngle(GUN_CHECK_LOCK + 1)).toBeCloseTo(Math.PI * 2, 2);
  });
});
