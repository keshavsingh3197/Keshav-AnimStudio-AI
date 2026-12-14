import { fxFromTag } from '../video-cartoon/comedy-fx';
import { lookFromTag } from '../video-cartoon/trailer-fx';
import { parseComedyScript } from './comedy-script';
import {
  BRIEF_DEFAULTS, BriefConfig, DEFAULT_FIXES, EXAMPLE_SCRIPT, analyseScript, beatSheet, beatsCsv, beatsText, buildBrief, castLinesOf,
  characterTracks, cleanReply, exampleFor, joinParts, repairScript, suggestTag,
} from './movie-code';

const CAST = `[TITLE]: Test
[CAST]: Pappu | youth | orange hoodie | voice=man
[CAST]: Chintu | child | green shirt | voice=child
`;

/** A scene whose windows tile its 10 seconds exactly. */
const CLEAN = `${CAST}[SCENE]: street | day | camera=push | music=chase | length=10
[Pappu]: (happy, wave, at=0.0-4.0) Hello there my friend, how are you today?
[Chintu]: (laughing, points, at=4.0-7.0) I am fine, look at that!
[Pappu]: (surprised, shrug, at=7.0-10.0) [boing] ♪
`;

const codes = (script: string, options = {}) => analyseScript(script, options).issues.map((i) => i.code);
const find = (script: string, code: string, options = {}) => analyseScript(script, options).issues.find((i) => i.code === code);
const brief = (over: Partial<BriefConfig> = {}) => buildBrief({ ...BRIEF_DEFAULTS, ...over });

describe('buildBrief', () => {
  it('writes the settings, the second-by-second rules and the whole format', () => {
    const text = brief({ idea: 'a samosa chase', language: 'Hinglish', style: '3d', seconds: 180, scenes: 4 });
    expect(text).toContain('Idea:      a samosa chase');
    expect(text).toContain('Hinglish (Hindi in Roman letters)');
    expect(text).toContain('3:00 (180 seconds) in 4 scenes');
    expect(text).toContain('SECOND-BY-SECOND RULES');
    expect(text).toContain('HOW TO ANSWER');
    expect(text).toContain('THE FORMAT (every word AnimStudio understands)');
    expect(text).toContain('THIS IS THE 3D TEMPLATE');
    expect(text).toContain('[SETTINGS]');
  });

  it('asks for a scene about every 30 to 90 seconds when the count is left out', () => {
    expect(brief({ seconds: 180, scenes: null })).toContain('about 3 to 6 scenes');
    expect(brief({ seconds: null })).toContain('your choice');
  });

  it('the 2D brief carries the 2D template, and a vertical one says so', () => {
    const text = brief({ style: '2d', format: 'Vertical' });
    expect(text).toContain('THIS IS THE 2D TEMPLATE');
    expect(text).toContain('Vertical 9:16');
  });

  it('sets how often something new must happen from the detail level', () => {
    expect(brief({ detail: 'second' })).toContain('at least every 2 seconds');
    expect(brief({ detail: 'steady' })).toContain('at least every 4 seconds');
    expect(brief({ detail: 'line' })).toContain('Every line or action gets its own at= time window');
  });

  it('uses the cast already in the script, word for word, when asked', () => {
    const text = brief({ cast: 'script', script: CLEAN });
    expect(text).toContain('[CAST]: Pappu | youth | orange hoodie | voice=man');
    expect(text).toContain('[CAST]: Chintu | child | green shirt | voice=child');
    expect(castLinesOf(CLEAN)).toHaveLength(2);
  });

  it('asks for an invented cast when the script has none, and uses a written one', () => {
    expect(brief({ cast: 'script', script: '' })).toContain('invent 2 to 5 characters');
    expect(brief({ cast: 'custom', castText: 'Raja | king | gold crown' })).toContain('Raja | king | gold crown');
  });

  it('names a video to match, with the reminder to use only one you may remake', () => {
    const text = brief({ video: 'https://youtu.be/example' });
    expect(text).toContain('https://youtu.be/example');
    expect(text).toContain('match it second by second');
    expect(text).toContain('Use only a video you made');
  });

  it('asks the tool to repair a script, listing what the checker found', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-4) Hello there friend\n[Chintu]: (happy, at=7-10) Hi!\n`;
    const found = analyseScript(script).issues;
    expect(found.length).toBeGreaterThan(0);
    const text = brief({ mode: 'improve', script }, );
    expect(text).toContain('----- MY SCRIPT START -----');
    expect(text).toContain('Repair it');
    const withFindings = buildBrief({ ...BRIEF_DEFAULTS, mode: 'improve', script }, found);
    expect(withFindings).toContain('WHAT THE CHECKER FOUND');
    expect(withFindings).toContain(found[0].message);
  });

  it('writes a new script when there is nothing to improve', () => {
    expect(brief({ mode: 'improve', script: '  ' })).toContain('Write a 3D cartoon movie script');
  });

  it('does not repeat the guide\'s own how-to paragraphs', () => {
    expect(brief()).not.toContain('HOW TO USE THIS WITH AN AI TOOL');
  });

  it('its own example is a clean 12-second scene the app reads without a warning', () => {
    const script = parseComedyScript(EXAMPLE_SCRIPT);
    expect(script.warnings).toEqual([]);
    const report = analyseScript(EXAMPLE_SCRIPT);
    expect(report.issues).toEqual([]);
    expect(report.seconds).toBe(12);
    expect(report.scenes[0].covered).toBe(1);
  });

  it('shows the example in the brief\'s own style and format, and says what it is for', () => {
    const flat = brief({ style: '2d', format: 'Vertical', language: 'Hindi' });
    expect(flat).toContain('  [STYLE]: 2D');
    expect(flat).toContain('  [FORMAT]: Vertical');
    expect(flat).not.toContain('  [STYLE]: 3D');
    expect(flat).toContain('only shows the shape');
    expect(flat).toContain('Hindi (Devanagari)');
    expect(brief({ style: '3d', format: 'Wide' })).toContain('  [STYLE]: 3D');
  });

  it('keeps the example a clean scene in every style and format', () => {
    for (const style of ['2d', '3d'] as const) {
      for (const format of ['Wide', 'Vertical'] as const) {
        const example = exampleFor(style, format);
        expect(parseComedyScript(example).warnings).toEqual([]);
        expect(analyseScript(example).issues).toEqual([]);
      }
    }
  });
});

describe('analyseScript', () => {
  it('finds nothing wrong with a script whose windows tile its scenes', () => {
    const report = analyseScript(CLEAN);
    expect(report.issues).toEqual([]);
    expect(report.seconds).toBe(10);
    expect(report.lines).toBe(3);
    expect(report.scenes[0].gaps).toEqual([]);
  });

  it('says a scene with times but no length= is squeezed into its estimate, and what to add', () => {
    const script = `${CAST}[SCENE]: street | day\n[Pappu]: (happy, at=0-30) Hi\n[Chintu]: (happy, at=30-60) Hello\n`;
    const issue = find(script, 'no-length');
    expect(issue?.level).toBe('error');
    expect(issue?.fix).toBe('add-length');
    expect(issue?.message).toContain('length=60');
  });

  it('flags lines with no time when others in the scene have one', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-4) Hello friend\n[Chintu]: (happy) Hi there\n[Pappu]: (happy, at=7-10) Bye\n`;
    const issue = find(script, 'partial');
    expect(issue?.level).toBe('warn');
    expect(issue?.fix).toBe('fit-times');
    expect(issue?.message).toContain('line 6');
    expect(issue?.line).toBe(6);
  });

  it('finds empty stretches between lines and at the end of a scene', () => {
    const script = `${CAST}[SCENE]: street | length=12\n[Pappu]: (happy, at=0-3) Hello there friend\n[Chintu]: (happy, at=6-9) I am fine today\n`;
    const gaps = analyseScript(script).issues.filter((i) => i.code === 'gap');
    expect(gaps).toHaveLength(2);
    expect(gaps[0].message).toContain('from 3 s to 6 s');
    expect(gaps[1].message).toContain('from 9 s to 12 s');
    expect(gaps[0].fix).toBe('close-gaps');
    expect(analyseScript(script).scenes[0].covered).toBeCloseTo(0.5, 2);
  });

  it('does not call a gap that is too long to hold a pose fixable', () => {
    const script = `${CAST}[SCENE]: street | length=40\n[Pappu]: (happy, at=0-3) Hello there friend\n[Chintu]: (happy, at=30-40) I am fine today my friend\n`;
    const gap = find(script, 'gap');
    expect(gap?.fix).toBeNull();
    expect(gap?.message).toContain('write beats for it');
  });

  it('flags one character saying two lines at once, and others being timed together', () => {
    const same = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-5) Hello there\n[Pappu]: (happy, at=3-10) Hello again my friend\n`;
    expect(find(same, 'overlap-same')?.level).toBe('warn');
    const other = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-5) Hello there\n[Chintu]: (happy, at=2-10) Hi my friend\n`;
    expect(find(other, 'overlap')?.level).toBe('info');
    expect(find(other, 'overlap-same')).toBeUndefined();
  });

  it('lets a title card and the narrator share a window', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[CARD]: (at=0.0-4.5) MY CHANNEL\n[NARRATOR]: (at=0.0-4.5) [intro] ♪\n[Pappu]: (happy, at=4.5-10) Hello there my friend\n`;
    expect(codes(script)).not.toContain('overlap-same');
    expect(codes(script)).not.toContain('overlap');
  });

  it('flags a line that runs past the scene, and one that starts after it', () => {
    const script = `${CAST}[SCENE]: street | length=5\n[Pappu]: (happy, at=0-3) Hello there friend\n[Chintu]: (happy, at=3-8) Hi my friend there\n[Pappu]: (happy, at=6-9) Bye\n`;
    expect(find(script, 'past-end')?.fix).toBe('clamp-ends');
    expect(find(script, 'after-end')?.level).toBe('error');
    expect(find(script, 'after-end')?.fix).toBeNull();
  });

  it('flags an at= that ends before it starts, and still reads the rest of the scene', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-5) Hello there friend\n[Chintu]: (happy, at=10-5) Hi my friend\n`;
    const issue = find(script, 'reversed');
    expect(issue?.level).toBe('error');
    expect(issue?.line).toBe(6);
    expect(issue?.message).toContain('at=5-10');
    expect(codes(script)).not.toContain('partial');
  });

  it('says when too many words are timed into too few seconds', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (angry, at=0-1) one two three four five six seven eight nine ten words here\n[Chintu]: (happy, at=1-10) ♪\n`;
    expect(find(script, 'fast-speech')?.message).toContain('12 words in 1 s');
  });

  it('asks for new beats where a silent beat is held, more firmly the longer it is', () => {
    const script = `${CAST}[SCENE]: street | length=20\n[Pappu]: (happy, drink, at=0-4.5) ♪\n[Chintu]: (happy, drink, at=4.5-20) [gulp] ♪\n`;
    const holds = analyseScript(script, { maxHold: 3, actionBoost: false }).issues.filter((i) => i.code === 'hold');
    expect(holds).toHaveLength(2);
    expect(holds[0].level).toBe('info');
    expect(holds[1].level).toBe('warn');
    expect(codes(script, { maxHold: 20 })).not.toContain('hold');
  });

  it('does not ask for new beats where the movie cuts a long action into beats by itself', () => {
    const script = `${CAST}[SCENE]: street | length=20\n[Pappu]: (happy, drink, at=0-4.5) ♪\n[Chintu]: (happy, drink, at=4.5-20) [gulp] ♪\n`;
    const report = analyseScript(script, { maxHold: 3 });
    // The 15.5-second drink becomes sip, next bottle, throw …; the 4.5-second one is too short to cut and is still asked about.
    const auto = report.issues.filter((i) => i.code === 'auto-beats');
    expect(auto).toHaveLength(1);
    expect(auto[0].level).toBe('info');
    expect(auto[0].line).toBe(6);
    expect(auto[0].message).toContain('drink, take-bottle, throw-bottle');
    expect(report.issues.filter((i) => i.code === 'hold').map((i) => i.line)).toEqual([5]);
    expect(report.issues.filter((i) => i.code === 'hold' && i.level === 'warn')).toEqual([]);
  });

  it('notes a spoken line held far longer than its words', () => {
    const script = `${CAST}[SCENE]: street | length=20\n[Pappu]: (happy, at=0-15) Hello\n[Chintu]: (happy, at=15-20) ♪\n`;
    expect(find(script, 'long-pause')?.level).toBe('info');
  });

  it('finds tags we do not have, with the one meant when it is close', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (angry, at=0-5) [gunfire] Take that! [dhoom]\n[Chintu]: (happy, at=5-10) [shakee] ♪\n`;
    const tags = analyseScript(script).issues.filter((i) => i.code === 'unknown-tag');
    expect(tags).toHaveLength(3);
    expect(tags[0].message).toContain('Did you mean [gunshot]?');
    expect(tags[1].message).toContain('will be taken out');
    expect(tags[2].message).toContain('[shake]');
    expect(tags[0].scene).toBe(1);
    expect(tags[0].line).toBe(5);
  });

  it('does not take a sound effect with a word of its own for an unknown tag', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (angry, at=0-5) [gunshot: BANG!] [glass: SMASH!] Take that!\n[Chintu]: (happy, at=5-10) ♪\n`;
    expect(codes(script)).not.toContain('unknown-tag');
  });

  it('compares the total with the length asked for', () => {
    expect(find(CLEAN, 'total', { targetSeconds: 60 })?.message).toContain('0:10');
    expect(find(CLEAN, 'total', { targetSeconds: 10 })).toBeUndefined();
    expect(find(CLEAN, 'total', { targetSeconds: 11 })).toBeUndefined();
  });

  it('notes scripts with no at= times at all', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy) Hello there\n[Chintu]: (happy) Hi my friend\n`;
    const issue = find(script, 'untimed');
    expect(issue?.level).toBe('info');
    expect(issue?.fix).toBe('time-all');
  });

  it('reads a whole downloaded template for its script', () => {
    const template = `THE RULES\n\n==================== YOUR SCRIPT WITH ALL CHANGES ====================\n(Paste this back into AnimStudio, or give it to any tool: it holds everything.)\n\n${CLEAN}`;
    expect(analyseScript(template).issues).toEqual([]);
    expect(analyseScript(template).seconds).toBe(10);
  });

  it('reads many scenes: coverage and length for each', () => {
    const two = `${CLEAN}[SCENE]: kitchen | night | length=6\n[Chintu]: (sad, at=0-3) Where is it now\n`;
    const report = analyseScript(two);
    expect(report.scenes).toHaveLength(2);
    expect(report.scenes[1].start).toBe(10);
    expect(report.scenes[1].length).toBe(6);
    expect(report.scenes[1].covered).toBeCloseTo(0.5, 2);
    expect(report.seconds).toBe(16);
  });
});

describe('repairScript', () => {
  it('writes the length= a scene\'s times need, so the movie keeps them', () => {
    const script = `${CAST}[SCENE]: street | day\n[Pappu]: (happy, at=0-30) Hi\n[Chintu]: (happy, at=30-60) Hello\n`;
    const fixed = repairScript(script);
    expect(fixed.script).toContain('[SCENE]: street | day | length=60');
    expect(fixed.changes[0]).toContain('added length=60');
    expect(analyseScript(fixed.script).seconds).toBe(60);
    expect(fixed.remaining.filter((i) => i.code === 'no-length')).toEqual([]);
  });

  it('keeps a scene\'s backdrop when it adds the length', () => {
    const script = `${CAST}[SCENE]: street | day | backdrop=studio\n[Pappu]: (happy, at=0-30) Hi\n`;
    expect(repairScript(script).script).toContain('backdrop=studio');
  });

  it('gives a line with no time a time in the free seconds between the others', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-4) Hello friend\n[Chintu]: (happy) Hi there\n[Pappu]: (happy, at=7-10) Bye\n`;
    const fixed = repairScript(script);
    const line = fixed.script.split('\n')[5];
    const at = /at=([\d.]+)-([\d.]+)/.exec(line);
    expect(at).toBeTruthy();
    expect(Number(at?.[1])).toBeCloseTo(4, 1);
    expect(Number(at?.[2])).toBeCloseTo(7, 1);
    expect(fixed.remaining.filter((i) => i.code === 'partial')).toEqual([]);
  });

  it('puts a reversed time right, and renames or takes out tags', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (angry, at=0-5) [gunfire] Take that! [dhoom]\n[Chintu]: (happy, at=10-5) Hi my friend\n`;
    const fixed = repairScript(script);
    expect(fixed.script).toContain('[gunshot] Take that!');
    expect(fixed.script).not.toContain('[dhoom]');
    expect(fixed.script).toContain('at=5-10');
    expect(fixed.changes).toContain('Line 5: [gunfire] → [gunshot]');
    expect(fixed.changes.some((c) => c.startsWith('Line 6: at=10-5'))).toBe(true);
    expect(fixed.remaining.filter((i) => i.level !== 'info')).toEqual([]);
  });

  it('keeps the word a renamed sound effect shows', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (angry, at=0-10) [gunfire: BANG!] Take that!\n`;
    expect(repairScript(script).script).toContain('[gunshot: BANG!]');
  });

  it('pulls a line that runs past the scene back inside it', () => {
    const script = `${CAST}[SCENE]: street | length=5\n[Pappu]: (happy, at=0-3) Hello there friend\n[Chintu]: (happy, at=3-8) Hi my friend there\n`;
    const fixed = repairScript(script);
    expect(fixed.script).toContain('at=3-5');
    expect(fixed.remaining.filter((i) => i.code === 'past-end')).toEqual([]);
  });

  it('moves a line that overlaps the same speaker\'s line before it', () => {
    const script = `${CAST}[SCENE]: street | length=10\n[Pappu]: (happy, at=0-5) Hello there\n[Pappu]: (happy, at=3-10) Hello again my friend\n`;
    const fixed = repairScript(script);
    expect(fixed.script).toContain('at=5-10');
    expect(fixed.remaining.filter((i) => i.code === 'overlap-same')).toEqual([]);
  });

  it('holds a pose through an empty stretch only when asked', () => {
    const script = `${CAST}[SCENE]: street | length=9\n[Pappu]: (happy, at=0-3) Hello there friend\n[Chintu]: (happy, at=6-9) I am fine today\n`;
    expect(DEFAULT_FIXES).not.toContain('close-gaps');
    expect(repairScript(script).script).toBe(script);
    const held = repairScript(script, { fixes: [...DEFAULT_FIXES, 'close-gaps'] });
    expect(held.script).toContain('at=0-6');
    expect(held.changes[0]).toContain('closed 1 empty stretch (3 s in all)');
    expect(held.remaining.filter((i) => i.code === 'gap')).toEqual([]);
  });

  it('writes every line\'s time, and the scene\'s length, when asked', () => {
    const script = `${CAST}[SCENE]: street | day\n[Pappu]: (happy) Hello there friend, how are you doing today?\n[Chintu]: (happy) Fine thanks!\n`;
    const before = parseComedyScript(script);
    const fixed = repairScript(script, { fixes: ['time-all'] });
    const lines = fixed.script.split('\n');
    expect(lines[4]).toMatch(/at=0-[\d.]+\)/);
    expect(lines[5]).toMatch(/at=[\d.]+-[\d.]+\)/);
    expect(fixed.script).toMatch(/\[SCENE\]: street \| day \| length=[\d.]+/);
    expect(fixed.remaining.filter((i) => i.level !== 'info')).toEqual([]);
    expect(analyseScript(fixed.script).seconds).toBeCloseTo(before.scenes[0].estimatedSeconds, 0);
    expect(analyseScript(fixed.script).scenes[0].covered).toBeCloseTo(1, 1);
  });

  it('changes nothing in a script that is already right', () => {
    const fixed = repairScript(CLEAN);
    expect(fixed.script).toBe(CLEAN);
    expect(fixed.changes).toEqual([]);
  });

  it('is done after one pass, keeps the line count and the line endings, and adds no warnings', () => {
    const messy = `${CAST}[SCENE]: street | day\n[Pappu]: (angry, at=0-5) [gunfire] Take that! [dhoom]\n[Chintu]: (happy, at=10-5) Hi my friend\n[Pappu]: (happy, at=40-45) Bye\n[Chintu]: (happy) Bye bye\n`;
    const crlf = messy.replace(/\n/g, '\r\n');
    const once = repairScript(crlf);
    const twice = repairScript(once.script);
    expect(twice.script).toBe(once.script);
    expect(twice.changes).toEqual([]);
    expect(once.script).toContain('\r\n');
    expect(once.script.split('\r\n')).toHaveLength(crlf.split('\r\n').length);
    expect(parseComedyScript(once.script).warnings.length).toBeLessThanOrEqual(parseComedyScript(crlf).warnings.length);
  });

  it('leaves a downloaded template alone', () => {
    const template = `THE RULES\n\n==================== YOUR SCRIPT WITH ALL CHANGES ====================\n\n${CLEAN}`;
    const fixed = repairScript(template);
    expect(fixed.script).toBe(template);
    expect(fixed.changes).toEqual([]);
  });

  it('fixes a scene that has lines before any [SCENE] line', () => {
    const script = `${CAST}[Pappu]: (happy, at=0-30) Hi there\n[Chintu]: (happy, at=30-60) Hello\n`;
    const fixed = repairScript(script);
    expect(fixed.script).toContain('[SCENE]: Scene 1 | length=60');
    expect(analyseScript(fixed.script).seconds).toBe(60);
  });
});

describe('suggestTag', () => {
  it('finds the tag a slip meant, and nothing for nonsense', () => {
    expect(suggestTag('gunfire')).toBe('gunshot');
    expect(suggestTag('shakee')).toBe('shake');
    expect(suggestTag('speedlines')).toBe('speed_lines');
    expect(suggestTag('qwertyuiop')).toBeNull();
    expect(suggestTag('ab')).toBeNull();
  });

  it('only ever suggests a tag we have', () => {
    for (const slip of ['gunfire', 'shot', 'explode', 'blast', 'lightning', 'thunder', 'camerashake', 'screenshake', 'applause', 'cheering', 'rainfall', 'fog', 'sirenwail', 'punch', 'kick', 'slowmotion', 'slowmo', 'shakee', 'explosionn', 'whooshh']) {
      const tag = suggestTag(slip);
      expect(tag).not.toBeNull();
      expect(!!(fxFromTag(tag as string) || lookFromTag(tag as string))).toBe(true);
    }
  });
});

describe('beatSheet', () => {
  const SHEET = `${CAST}[SCENE]: street | day | camera=push | music=chase | look=rain | length=6\n[Pappu]: (happy, wave, at=0-3) [boing] Hello there!\n[Chintu]: (angry, points, at=3-6) [shake] Go away now\n[SCENE]: kitchen | night | length=4\n[Chintu]: (sad, at=0-4) ♪\n`;

  it('has one beat for every second, with the stage, camera, music, sounds and looks', () => {
    const beats = beatSheet(SHEET);
    expect(beats).toHaveLength(10);
    expect(beats[0].clock).toBe('0:00');
    expect(beats[0].scene).toBe(1);
    expect(beats[0].onStage).toEqual(['Pappu', 'Chintu']);
    expect(beats[0].camera).toBe('push');
    expect(beats[0].music).toBe('chase');
    expect(beats[0].looks).toContain('rain');
    expect(beats[0].speaking[0].speaker).toBe('Pappu');
    expect(beats[0].soundEffects.map((s) => s.effect)).toContain('boing');
    expect(beats[3].speaking[0].speaker).toBe('Chintu');
    expect(beats[6].scene).toBe(2);
    expect(beats[6].camera).toBe('auto');
    expect(beats[6].music).toBeNull();
  });

  it('reads out as text with a heading for each scene', () => {
    const text = beatsText(beatSheet(SHEET));
    expect(text).toContain('SCENE 1 · street · camera push · music chase · on stage: Pappu, Chintu');
    expect(text).toContain('0:00  Pappu (happy, wave): Hello there!');
    expect(text).toContain('SCENE 2 · kitchen');
    expect(text.split('\n').filter((l) => /^\d+:\d\d /.test(l))).toHaveLength(10);
  });

  it('reads out as CSV with a header and a row for every second', () => {
    const rows = beatsCsv(beatSheet(SHEET)).split('\r\n');
    expect(rows).toHaveLength(11);
    expect(rows[0]).toBe('second,clock,scene,place,scene_time,on_stage,camera,music,speaking,sounds,looks');
    expect(rows[1]).toContain('Pappu (happy, wave): Hello there!');
  });

  it('is empty for a script with no lines', () => {
    expect(beatSheet('')).toEqual([]);
    expect(beatsText([])).toBe('');
  });

  it('follows each character through the movie', () => {
    const tracks = characterTracks(SHEET);
    const pappu = tracks.find((t) => t.who === 'Pappu');
    const chintu = tracks.find((t) => t.who === 'Chintu');
    expect(pappu?.acting).toBe(3);
    expect(pappu?.onStage).toBe(6);
    expect(pappu?.entries[0].action).toBe('wave');
    expect(chintu?.acting).toBe(7);
    expect(chintu?.entries).toHaveLength(2);
    expect(chintu?.entries[1].start).toBe(6);
  });
});

const FENCE = '```';
const typicalAnswer = (script: string) => `Sure! Here is your movie script, every second planned:\n\n${FENCE}text\n${script}${FENCE}\n\nLet me know if you want more scenes or a different ending!`;

describe('cleanReply', () => {
  it('takes the script out of its code block, with the chat before and after', () => {
    const r = cleanReply(typicalAnswer(CLEAN));
    expect(r.script).toBe(CLEAN);
    expect(r.notes.join(' ')).toContain('code block');
    expect(r.more).toBe(false);
  });

  it('takes off chat before and after a script that has no code block', () => {
    const r = cleanReply(`Here you go!\n\n${CLEAN}\nHope you like it.`);
    expect(r.script).toBe(CLEAN);
    expect(r.notes.join(' ')).toContain('2 lines of chat');
  });

  it('joins a script an AI tool split into several code blocks', () => {
    const one = '[SCENE]: street | day | length=4\n[Pappu]: (happy, wave, at=0-4) Hello there my friend, how are you?\n';
    const two = '[SCENE]: market | day | length=4\n[Chintu]: (happy, wave, at=0-4) Hello there my friend, how are you?\n';
    const r = cleanReply(`Scene one:\n${FENCE}\n${one}${FENCE}\nScene two:\n${FENCE}\n${two}${FENCE}\nDone.`);
    expect(r.script).toContain('street');
    expect(r.script).toContain('market');
    expect(r.notes.join(' ')).toContain('Joined 2 code blocks');
    expect(r.script).not.toContain('Scene one');
  });

  it('says when the tool is waiting to be told to continue, inside the block or after it', () => {
    const inside = cleanReply(`${FENCE}\n${CLEAN}# CONTINUE?\n${FENCE}`);
    expect(inside.more).toBe(true);
    expect(inside.script).toBe(CLEAN);
    const after = cleanReply(`${FENCE}\n${CLEAN}${FENCE}\n# CONTINUE?`);
    expect(after.more).toBe(true);
    expect(after.script).toBe(CLEAN);
    expect(after.notes.join(' ')).toContain('continue');
    expect(cleanReply(CLEAN).more).toBe(false);
  });

  it('takes bullet points, rules and bold headings off a script', () => {
    const messy = '**Scene 1 — The chase**\n---\n[SCENE]: street | day | length=4\n- [Pappu]: (happy, wave, at=0-4) Hello there my friend, how are you?\n---\n';
    const r = cleanReply(messy);
    expect(r.script).toBe('[SCENE]: street | day | length=4\n[Pappu]: (happy, wave, at=0-4) Hello there my friend, how are you?\n');
    expect(r.notes.join(' ')).toContain('bullet');
  });

  it('leaves a plain story, and a clean script, as they are', () => {
    const story = cleanReply('Once upon a time there was a monkey.\nThe end.');
    expect(story.script).toBe('Once upon a time there was a monkey.\nThe end.\n');
    expect(story.notes).toEqual([]);
    const clean = cleanReply(CLEAN);
    expect(clean.script).toBe(CLEAN);
    expect(clean.notes).toEqual([]);
    expect(cleanReply(clean.script).script).toBe(clean.script);
  });

  it('reads Windows line endings, and an empty answer', () => {
    expect(cleanReply(typicalAnswer(CLEAN).replace(/\n/g, '\r\n')).script).toBe(CLEAN);
    expect(cleanReply('  \n ').script).toBe('');
  });

  it('gives a script the checker finds nothing to fix in', () => {
    const r = cleanReply(typicalAnswer(EXAMPLE_SCRIPT + '\n'));
    expect(r.script.trim()).toBe(EXAMPLE_SCRIPT);
    expect(analyseScript(r.script).issues).toEqual([]);
    expect(parseComedyScript(r.script).warnings).toEqual([]);
  });
});

describe('joinParts', () => {
  const PART2 = `[TITLE]: Test
[STYLE]: 2D
[CAST]: Pappu | youth | orange hoodie | voice=man
[CAST]: Mummy | woman | red saree | voice=woman
[SCENE]: kitchen | day | length=6
[Mummy]: (angry, point, at=0.0-6.0) Pappu, idhar aao abhi, samosa kahan hai?
`;

  it('puts the new scenes after the old ones, once, with the new cast beside the old', () => {
    const joined = joinParts(CLEAN, PART2);
    const script = parseComedyScript(joined);
    expect(script.scenes.length).toBe(2);
    expect(joined.match(/\[TITLE\]/g)).toHaveLength(1);
    expect(joined.match(/\[CAST\]: Pappu/g)).toHaveLength(1);
    expect(joined).toContain('[CAST]: Mummy');
    expect(joined.indexOf('[CAST]: Mummy')).toBeLessThan(joined.indexOf('[SCENE]: street'));
    expect(script.warnings).toEqual([]);
    expect(analyseScript(joined).seconds).toBe(16);
  });

  it('is the part itself when there is no script yet, and keeps the script\'s line endings', () => {
    expect(joinParts('  ', PART2)).toBe(PART2);
    const joined = joinParts(CLEAN.replace(/\n/g, '\r\n'), PART2);
    expect(joined).toContain('\r\n');
    expect(joined.replace(/\r\n/g, '')).not.toContain('\n');
  });

  it('adds a part with no header of its own', () => {
    const joined = joinParts(CLEAN, '[SCENE]: kitchen | day | length=6\n[Pappu]: (happy, wave, at=0-6) Hello there my friend, how are you?\n');
    expect(parseComedyScript(joined).scenes.length).toBe(2);
    expect(joined.trimEnd().split('\n').slice(-3)[0]).toBe('');
  });
});

describe('chat in a script', () => {
  const CHAT = `Sure! Here is your script:\n${CLEAN}---\nHope you like it!\n`;

  it('says which lines the narrator would say aloud, and that they can be fixed', () => {
    const chatter = analyseScript(CHAT).issues.filter((i) => i.code === 'chatter');
    expect(chatter.map((i) => i.line)).toEqual([1, 2 + CLEAN.trimEnd().split('\n').length, 3 + CLEAN.trimEnd().split('\n').length]);
    expect(chatter.every((i) => i.fix === 'drop-chatter' && i.level === 'warn')).toBe(true);
    expect(chatter[0].message).toContain('Sure! Here is your script:');
  });

  it('turns them into notes: same number of lines, nothing said, done after one pass', () => {
    const r = repairScript(CHAT);
    expect(r.script.split('\n').length).toBe(CHAT.split('\n').length);
    expect(r.script.startsWith('# Sure! Here is your script:')).toBe(true);
    expect(r.remaining.filter((i) => i.code === 'chatter')).toEqual([]);
    expect(r.changes[0]).toContain('turned into');
    expect(repairScript(r.script).changes).toEqual([]);
    expect(parseComedyScript(r.script).warnings).toEqual(parseComedyScript(CLEAN).warnings);
  });

  it('leaves a plain story alone, and only notes a stray line inside a script', () => {
    expect(analyseScript('Once upon a time there was a monkey.\nThe end.').issues.filter((i) => i.code === 'chatter' || i.code === 'plain-line')).toEqual([]);
    const stray = CLEAN.replace('[Chintu]', 'Meanwhile, far away…\n[Chintu]');
    const issues = analyseScript(stray).issues;
    expect(issues.some((i) => i.code === 'chatter')).toBe(false);
    expect(issues.find((i) => i.code === 'plain-line')?.level).toBe('info');
  });

  it('counts the fix as a safe one', () => {
    expect(DEFAULT_FIXES).toContain('drop-chatter');
  });
});

describe('the second-by-second sheet with the Action boost', () => {
  const script = `${CAST}[SCENE]: street | length=20\n[Chintu]: (happy, drink, at=0-18) ♪\n[Pappu]: (happy, wave, at=18-20) ♪\n`;
  const actionsOf = (beats: ReturnType<typeof beatSheet>) => [...new Set(beats.flatMap((b) => b.speaking.map((p) => p.action)))];

  it('shows the beats a long action is cut into, second by second', () => {
    const beats = beatSheet(script);
    expect(actionsOf(beats)).toEqual(expect.arrayContaining(['drink', 'take-bottle', 'throw-bottle', 'wave']));
    expect(beats.some((b) => b.note.includes('→'))).toBe(true);
    // The sounds of the beats are in it too: a glug, a clink, a whoosh and the smash.
    const heard = new Set(beats.flatMap((b) => b.soundEffects.map((f) => f.effect)));
    for (const fx of ['gulp', 'clink', 'whoosh', 'glass']) expect(heard.has(fx)).toBe(true);
  });

  it('shows the long action as one, as the script wrote it, when the boost is off', () => {
    const beats = beatSheet(script, { actionBoost: false });
    expect(actionsOf(beats)).toEqual(['drink', 'wave']);
    expect(beats.some((b) => b.note.includes('→'))).toBe(false);
  });

  it('lists each beat in a character’s track', () => {
    const chintu = (options?: { actionBoost?: boolean }) => characterTracks(script, options).find((t) => t.who === 'Chintu')!;
    expect(chintu().entries.length).toBeGreaterThanOrEqual(6);
    expect(chintu().entries.map((e) => e.action)).toEqual(expect.arrayContaining(['drink', 'take-bottle', 'throw-bottle']));
    expect(chintu({ actionBoost: false }).entries.length).toBe(1);
    // The time they act is the same either way.
    expect(chintu().acting).toBeCloseTo(chintu({ actionBoost: false }).acting, 1);
  });
});
