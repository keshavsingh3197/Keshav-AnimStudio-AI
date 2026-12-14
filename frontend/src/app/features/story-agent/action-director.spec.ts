import { SAMPLE_PUSHPA_RULE, parseComedyScript } from './comedy-script';
import { MovieScene, planMovie } from './story-movie';
import { actionBeats, arrange, directMovie, directScene, planLine, shotTimes, toneOf } from './action-director';
import { COMEDY_FX } from '../video-cartoon/comedy-fx';
import { stuntSounds } from '../video-cartoon/cartoon-stunts';

const scenesOf = (script: string): MovieScene[] => {
  const parsed = parseComedyScript(script);
  return planMovie(parsed.scenes, () => true, (s) => s.estimatedSeconds, undefined, false, (s) => parsed.edits[s.number]);
};

const CAST = `[TITLE]: Camp
[CAST]: Pushpa | youth | white open shirt | voice=man
[CAST]: Shekhawat | police | khaki | voice=man
`;

/** One campfire scene with the two of them placed, and the lines you give it. */
const camp = (lines: string, seconds = 40): MovieScene =>
  scenesOf(`${CAST}[SCENE]: campfire | night | length=${seconds}
[PLACE]: Shekhawat | x=0.28 | y=0.86 | face=right
[PLACE]: Pushpa | x=0.72 | y=0.86 | face=left
${lines}
`)[0];

const DRINK = '[Pushpa]: (happy, drink, at=1.0-20.0) [gulp: GLUG-GLUG!] ♪';

describe('the Action Director: a long drink', () => {
  const scene = camp(DRINK);
  const directed = directScene(scene);
  const beats = actionBeats(directed);
  const lineId = scene.timeline.lines[0].line.id;

  it('is cut into sip, next bottle, throw and smash, over and over, over the same seconds', () => {
    expect(beats.length).toBeGreaterThanOrEqual(6);
    expect(beats.slice(0, 4).map((b) => b.gesture)).toEqual(['drink', 'take-bottle', 'throw-bottle', 'drink']);
    expect(beats[0].start).toBe(1);
    expect(beats[beats.length - 1].end).toBeCloseTo(20, 6);
    expect(beats[beats.length - 1].gesture).toBe('throw-bottle');
    beats.slice(1).forEach((b, i) => expect(b.start).toBeCloseTo(beats[i].end, 6));
    expect(beats.every((b) => b.of === lineId)).toBe(true);
    expect(beats.every((b) => b.end - b.start >= 0.8)).toBe(true);
  });

  it('gives every beat its own sound: a glug, a clink, a whoosh and the smash', () => {
    const inside = (fx: string, from: number, to: number) => directed.fx.filter((c) => c.fx === fx && c.at >= from - 1e-6 && c.at <= to + 1e-6);
    for (const b of beats) {
      if (b.gesture === 'drink') expect(inside('gulp', b.start, b.end).length).toBeGreaterThan(0);
      if (b.gesture === 'take-bottle') expect(inside('clink', b.start, b.end).length).toBeGreaterThan(0);
      if (b.gesture === 'throw-bottle') {
        expect(inside('whoosh', b.start, b.end).length).toBeGreaterThan(0);
        expect(inside('glass', b.start, b.end).length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the script’s own glug (once), made to go off as the bottle reaches the mouth', () => {
    const first = beats[0];
    const glugs = directed.fx.filter((c) => c.fx === 'gulp' && c.word === 'GLUG-GLUG!' && c.at >= first.start && c.at <= first.end);
    expect(glugs.length).toBe(1);
    expect(glugs[0].at).toBeGreaterThan(first.start);
  });

  it('never plays two sounds of one kind on top of each other', () => {
    for (const a of directed.fx) {
      for (const b of directed.fx) {
        if (a !== b && a.fx === b.fx) expect(Math.abs(a.at - b.at)).toBeGreaterThanOrEqual(0.45);
      }
    }
  });

  it('pushes the camera in on a sip and pulls it back as the next bottle is taken', () => {
    for (const b of beats) {
      const looks = (directed.looks ?? []).filter((l) => l.at >= b.start - 1e-6 && l.at <= b.end);
      if (b.gesture === 'drink' && b.start > 1) expect(looks.some((l) => l.look === 'zoom-in')).toBe(true);
      if (b.gesture === 'take-bottle') expect(looks.some((l) => l.look === 'zoom-out')).toBe(true);
    }
  });

  it('leaves the script’s lines, times and length exactly as they were', () => {
    expect(directed.timeline).toBe(scene.timeline);
    expect(directed.duration).toBe(scene.duration);
    expect(scene.staged).toBeUndefined();
    expect(scene.fx.every((c) => c.fx === 'gulp')).toBe(true);
    // The staged timeline holds the speaker's line cut up, with its words and feeling, and nothing else added.
    const staged = directed.staged!;
    expect(staged.lines.length).toBe(beats.length);
    expect(staged.lines.every((l) => l.line.speaker === scene.timeline.lines[0].line.speaker && l.line.emotion === 'happy')).toBe(true);
    expect(staged.lines.every((l) => l.line.beat === true)).toBe(true);
  });

  it('gives the same beats every time, and cutting twice changes nothing more', () => {
    expect(actionBeats(directScene(scene))).toEqual(beats);
    expect(directScene(directed)).toBe(directed);
  });
});

describe('the Action Director: a revolver', () => {
  it('is checked, aimed, then fired; the click-clack becomes the cylinder’s full ratchet, and the shots land inside the firing', () => {
    const directed = directScene(camp('[Pushpa]: (angry, shoot-gun, at=2.0-5.5) [zoom_in] [flash] [reload: CLICK-CLACK!] Oye! [sting]'));
    const beats = actionBeats(directed);
    expect(beats.map((b) => b.gesture)).toEqual(['check-gun', 'aim-gun', 'shoot-gun']);
    expect(beats[0].start).toBe(2);
    expect(beats[2].end).toBeCloseTo(5.5, 6);
    expect(directed.fx.some((c) => c.fx === 'reload')).toBe(false);
    const spin = directed.fx.filter((c) => c.fx === 'spin');
    expect(spin.length).toBe(1);
    expect(spin[0].at).toBeGreaterThanOrEqual(beats[0].start);
    expect(spin[0].at).toBeLessThan(beats[0].end);
    const shots = directed.fx.filter((c) => c.fx === 'gunshot');
    expect(shots.length).toBeGreaterThanOrEqual(1);
    expect(shots.length).toBeLessThanOrEqual(4);
    expect(shots.every((c) => c.at >= beats[2].start && c.at <= beats[2].end)).toBe(true);
    // The close-up of the cylinder starts with the check and runs about as long as its count.
    const close = (directed.looks ?? []).filter((l) => l.look === 'gun-check');
    expect(close.length).toBe(1);
    expect(close[0].at).toBeGreaterThanOrEqual(beats[0].start - 1e-6);
    expect(close[0].at).toBeLessThan(beats[0].end);
  });

  it('fires first when the script starts with a shot, and checks the gun after it; the script’s own shot stays', () => {
    const directed = directScene(camp('[Pushpa]: (angry, shoot-gun, at=2.0-5.0) [gunshot: BANG!] [flash] ♪'));
    const beats = actionBeats(directed);
    expect(beats.map((b) => b.gesture)).toEqual(['shoot-gun', 'check-gun']);
    expect(directed.fx.filter((c) => c.fx === 'gunshot' && Math.abs(c.at - 2) < 0.01).length).toBe(1);
  });

  it('checks the gun and then aims it when it is only aimed for a long time', () => {
    const beats = actionBeats(directScene(camp('[Pushpa]: (shouting, aim-gun, at=2.0-7.0) ♪')));
    expect(beats.map((b) => b.gesture)).toEqual(['check-gun', 'aim-gun']);
  });
});

describe('the Action Director: talking', () => {
  it('changes the body language of a long line with how it is said, starting with the line’s own', () => {
    const scene = camp('[Shekhawat]: (angry, at=1.0-13.0) Ye kya ho raha hai yahan, mujhe sab samajh aa gaya hai, tum log yahan kya kar rahe ho, bolo!');
    const beats = actionBeats(directScene(scene));
    expect(beats.length).toBeGreaterThanOrEqual(3);
    expect(beats[0].gesture).toBe('angry');
    expect(new Set(beats.map((b) => b.gesture)).size).toBeGreaterThanOrEqual(3);
    expect(beats[0].start).toBe(1);
    expect(beats[beats.length - 1].end).toBeCloseTo(13, 6);
  });

  it('adds no sounds of its own to a talk: only the body moves', () => {
    const scene = camp('[Shekhawat]: (happy, at=1.0-13.0) Ha ha ha, arre waah, kya baat hai, maza aa gaya yaar, sach mein maza aa gaya!');
    expect(directScene(scene).fx).toEqual(scene.fx);
  });

  it('leaves short lines, short actions, the narrator and a card as they are', () => {
    const scene = camp(`[Pushpa]: (happy, drink, at=1.0-4.0) ♪
[Shekhawat]: (angry, at=5.0-8.0) Hello there my friend!
[NARRATOR]: (calm, at=9.0-21.0) A long story told for twelve seconds, then another one on top of it.`);
    expect(directScene(scene)).toBe(scene);
    expect(directMovie([scene])[0]).toBe(scene);
  });

  it('is switched off by the Action boost switch', () => {
    const scene = camp(DRINK);
    expect(directMovie([scene], { enabled: false })[0]).toBe(scene);
    expect(directMovie([scene])[0].staged).toBeDefined();
  });
});

describe('the Action Director: helpers', () => {
  type Cycle = Parameters<typeof arrange>[2];
  const CYCLE: Cycle = [
    { gesture: 'drink', seconds: 3, min: 2, max: 4, ends: true },
    { gesture: 'take-bottle', seconds: 1, min: 0.8, max: 1.6 },
    { gesture: 'throw-bottle', seconds: 2, min: 1.6, max: 3, ends: true },
  ];

  it('arranges whole beats that run into each other and end on an ending move', () => {
    const placed = arrange(5, 12, CYCLE)!;
    expect(placed.map((p) => p.move.gesture)).toEqual(['drink', 'take-bottle', 'throw-bottle', 'drink', 'take-bottle', 'throw-bottle']);
    expect(placed[0].start).toBe(5);
    expect(placed[placed.length - 1].end).toBeCloseTo(17, 9);
    placed.slice(1).forEach((p, i) => expect(p.start).toBeCloseTo(placed[i].end, 9));
  });

  it('gives up when no run of beats fits, rather than cutting a line badly', () => {
    expect(arrange(0, 1, CYCLE)).toBeNull();
    expect(arrange(0, 0, CYCLE)).toBeNull();
    expect(arrange(0, 5, [])).toBeNull();
  });

  it('never cuts a narrator line, a line that is already a beat, or an action with no recipe', () => {
    const scene = camp(DRINK);
    expect(planLine({ ...scene.timeline.lines[0], line: { ...scene.timeline.lines[0].line, speaker: 0 } }, scene.fx)).toBeNull();
    const directed = directScene(scene);
    expect(planLine(directed.staged!.lines[0], directed.fx)).toBeNull();
    const walk = { ...scene.timeline.lines[0], line: { ...scene.timeline.lines[0].line, gesture: 'walk' as const } };
    expect(planLine(walk, [])).toBeNull();
  });

  it('puts the shots on the muzzle flashes of the 3D stage, at most four', () => {
    const times = shotTimes(2, 5.5);
    expect(times.length).toBeGreaterThanOrEqual(1);
    expect(times.length).toBeLessThanOrEqual(4);
    for (const t of times) {
      expect(t).toBeGreaterThan(2);
      expect(t).toBeLessThan(5.5);
      expect(Math.abs(t * 3.5 - Math.round(t * 3.5))).toBeLessThan(1e-9);
    }
    expect(shotTimes(10, 10.2)[0]).toBeCloseTo(10.12, 6);
  });

  it('chooses the body language by how a line is said', () => {
    expect([toneOf('angry'), toneOf('shouting'), toneOf('laughing'), toneOf('excited'), toneOf('sad'), toneOf('scared'), toneOf('neutral'), toneOf('calm')])
      .toEqual(['loud', 'loud', 'joy', 'joy', 'low', 'shock', 'calm', 'calm']);
  });
});

describe('the Action Director on the Pushpa 2 spoof, scene 1 (the campfire)', () => {
  const scene = scenesOf(SAMPLE_PUSHPA_RULE)[0];
  const directed = directScene(scene);
  const beats = actionBeats(directed);

  it('has something happening in every second of the 19-second drink (4.5 to 23.5)', () => {
    const drinking = beats.filter((b) => b.start >= 4.5 - 1e-6 && b.end <= 23.5 + 1e-6);
    expect(drinking.length).toBeGreaterThanOrEqual(6);
    expect(drinking[0].gesture).toBe('drink');
    for (let t = 4.5; t < 23.5; t += 0.25) expect(drinking.some((b) => t >= b.start && t < b.end)).toBe(true);
    // The tenth second is the first bottle being thrown.
    expect(drinking.find((b) => 10 >= b.start && 10 < b.end)!.gesture).toBe('throw-bottle');
  });

  it('plays a sound at least every four seconds through the drink', () => {
    for (let t = 4.5; t + 4 <= 23.5; t += 0.5) expect(directed.fx.some((c) => c.at >= t && c.at < t + 4)).toBe(true);
  });

  it('checks the revolver (the cylinder counted close up), aims and fires from 35.0 s', () => {
    const gun = beats.filter((b) => b.start >= 35 - 1e-6 && b.end <= 38.5 + 1e-6);
    expect(gun.map((b) => b.gesture)).toEqual(['check-gun', 'aim-gun', 'shoot-gun']);
    expect(directed.fx.some((c) => c.fx === 'spin' && Math.abs(c.at - 35) < 0.3)).toBe(true);
    expect((directed.looks ?? []).some((l) => l.look === 'gun-check' && Math.abs(l.at - 35) < 0.3)).toBe(true);
    expect(directed.fx.filter((c) => c.fx === 'gunshot' && c.at >= 37 && c.at <= 38.5).length).toBeGreaterThanOrEqual(1);
  });

  it('keeps all fourteen of the script’s lines, with their times, as they were', () => {
    expect(directed.timeline).toBe(scene.timeline);
    expect(scene.timeline.lines.length).toBe(14);
  });
});

describe('the Action Director at the end of a scene', () => {
  it('puts no beat, sound or look past the cut when an action runs right up to it', () => {
    // The scene's length is pinned at the end of the drink: what the beats add must stop with the scene.
    const tight = camp('[Pushpa]: (happy, drink, at=0.0-19.0) ♪', 19);
    const directed = directScene(tight);
    expect(directed.duration).toBe(19);
    expect(directed.staged!.lines.every((l) => l.end <= 19 + 1e-9)).toBe(true);
    expect((directed.looks ?? []).every((l) => l.until <= 19 + 1e-9)).toBe(true);
    const added = directed.fx.filter((c) => !tight.fx.includes(c));
    const seconds = (fx: string) => COMEDY_FX.find((f) => f.id === fx)?.seconds ?? 0;
    expect(added.every((c) => c.at + seconds(c.fx) <= 19 + 0.05)).toBe(true);
  });

  it('takes away exactly the whole-line sounds planMovie gave an action line, so no beat sound is doubled', () => {
    // A drink with no tags gets one glug for the whole line from planMovie: after cutting, each sip has its own instead.
    const plain = camp('[Pushpa]: (happy, drink, at=1.0-20.0) ♪');
    const whole = stuntSounds('drink', 1, 20);
    expect(whole.every((w) => plain.fx.some((c) => c.fx === w.fx && Math.abs(c.at - w.at) < 1e-6))).toBe(true);
    const directed = directScene(plain);
    const sips = actionBeats(directed).filter((b) => b.gesture === 'drink');
    for (const s of sips) expect(directed.fx.filter((c) => c.fx === 'gulp' && c.at >= s.start && c.at <= s.end).length).toBe(1);
    expect(directed.fx.filter((c) => c.fx === 'gulp').length).toBe(sips.length);
  });
});
