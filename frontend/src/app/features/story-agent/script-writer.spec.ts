import { SAMPLE_SPOOF, parseComedyScript } from './comedy-script';
import { mergeScriptEdits, mergeScriptSettings, scriptWithEdits, settingsLine } from './script-writer';
import { SceneEdit } from './story-movie';

const SCRIPT = `[TITLE]: Test
[CAST]: Pappu | youth | orange hoodie | voice=man
[CAST]: Chintu | child | voice=child
[SCENE]: street | night | camera=push
[Pappu]: (happy, points) Hello there!
[Chintu]: (laughing) Ha ha!
[SCENE]: kitchen | day
[Pappu]: (sad) Where is my samosa?`;

describe('the script holds everything', () => {
  it('reads settings, places, stage changes, times, actions, lengths, backdrops and voices', () => {
    const s = parseComedyScript(`[SETTINGS]: captions=off | music_volume=40% | camera_moves=no | backdrop=studio
[CAST]: Pappu | youth | gemini=Fenrir | vault=Hero Pappu
[CAST]: Chintu | child
[SCENE]: street | length=12 | backdrop=auto
[PLACE]: Pappu | x=0.3 | y=0.86 | size=1.2 | face=left | left_arm=0.4/-1.4
[OFF STAGE]: Chintu
[ON STAGE]: Chintu
[Pappu]: (angry, do=fly-helicopter, at=1.5-4) Up we go!`);
    expect(s.warnings).toEqual([]);
    expect(s.settings).toEqual({ captions: false, musicVolume: 0.4, cameraMoves: false, backdrop: 'studio' });
    expect(s.aiVoices).toEqual({ Pappu: 'Fenrir' });
    expect(s.vaultCast).toEqual({ Pappu: 'Hero Pappu' });
    expect(s.scenes[0].lines![0].gesture).toBe('fly-helicopter');
    expect(s.edits[1]).toEqual({
      seconds: 12, backdrop: null, added: ['Chintu'], removed: ['chintu'], times: { 0: { start: 1.5, end: 4 } },
      places: { pappu: { x: 0.3, y: 0.86, size: 1.2, face: 'left', arms: { left: { up: 0.4, bend: -1.4 } } } },
    });
  });

  it('writes page changes into the script so reading it back gives the same movie', () => {
    const edits: Record<number, SceneEdit> = {
      1: {
        seconds: 9, backdrop: 'studio', camera: 'turn', music: 'epic', removed: ['chintu'],
        places: { pappu: { x: 0.25, y: 0.9, size: 1.3, yaw: 30 } },
        times: { 1: { start: 2, end: 3.5 } },
        lineActs: { 0: { emotion: 'angry', gesture: 'drive-jeep', target: 'Chintu' } },
        lineFx: { 1: 'crash' }, lineWords: { 1: 'DHISHOOM' },
      },
    };
    const text = scriptWithEdits(SCRIPT, edits, {
      settings: { captions: false, musicVolume: 0.5 }, aiVoices: { Pappu: 'Puck' }, vaultCast: {},
    });
    const back = parseComedyScript(text);
    expect(back.warnings).toEqual([]);
    expect(back.settings).toEqual({ captions: false, musicVolume: 0.5 });
    expect(back.aiVoices).toEqual({ Pappu: 'Puck' });
    expect(back.cameras[1]).toBe('turn');
    expect(back.music[1]).toBe('epic');
    expect(back.edits[1]).toEqual({
      seconds: 9, backdrop: 'studio', removed: ['chintu'],
      places: { pappu: { x: 0.25, y: 0.9, size: 1.3, yaw: 30 } }, times: { 1: { start: 2, end: 3.5 } },
    });
    const [first, second] = back.scenes[0].lines!;
    expect(first).toEqual(expect.objectContaining({ emotion: 'angry', gesture: 'drive-jeep', target: 'Chintu' }));
    expect(second.text).toContain('[crash: DHISHOOM]');
    expect(back.edits[2]).toBeUndefined();
    const spoof = parseComedyScript(SAMPLE_SPOOF);
    expect(scriptWithEdits(SAMPLE_SPOOF, spoof.edits, { settings: spoof.settings, aiVoices: spoof.aiVoices, vaultCast: spoof.vaultCast }))
      .toBe(SAMPLE_SPOOF);
    // Writing again with what the page read back from it changes nothing more.
    expect(scriptWithEdits(text, back.edits, { settings: { captions: false, musicVolume: 0.5 }, aiVoices: { Pappu: 'Puck' }, vaultCast: {} }))
      .toBe(text);
  });

  it('takes only what the script changed since it was last read, keeping page-only changes', () => {
    const page: Record<number, SceneEdit> = { 1: { seconds: 8, places: { pappu: { x: 0.2 }, chintu: { x: 0.7 } } }, 2: { camera: 'still' } };
    const was: Record<number, SceneEdit> = { 1: { places: { pappu: { x: 0.4 } } } };
    const now: Record<number, SceneEdit> = { 1: { places: { pappu: { x: 0.6 } }, seconds: 10 } };
    expect(mergeScriptEdits(page, was, now)).toEqual({
      1: { seconds: 10, places: { pappu: { x: 0.6 }, chintu: { x: 0.7 } } }, 2: { camera: 'still' },
    });
    // Unchanged script: the page wins; first read (no earlier script): the script wins.
    expect(mergeScriptEdits(page, now, now)).toEqual(page);
    expect(mergeScriptEdits({ 1: { seconds: 8 } }, null, { 1: { seconds: 10 } })).toEqual({ 1: { seconds: 10 } });
    expect(mergeScriptSettings({ captions: true, music: true }, { captions: false, music: true })).toEqual({ captions: false });
    expect(mergeScriptSettings(null, { music: true })).toEqual({ music: true });
  });
});

describe('the Action boost switch in the script', () => {
  it('is read from [SETTINGS] by any of its names, and written back', () => {
    for (const name of ['action_boost', 'action beats', 'actions']) {
      expect(parseComedyScript(`[SETTINGS]: ${name}=off\n[SCENE]: x\n[A]: hi`).settings.actionBoost).toBe(false);
      expect(parseComedyScript(`[SETTINGS]: ${name}=on\n[SCENE]: x\n[A]: hi`).settings.actionBoost).toBe(true);
    }
    expect(parseComedyScript('[SETTINGS]: action_boost=off\n[CAST]: A | youth\n[SCENE]: x\n[A]: hi').warnings).toEqual([]);
    expect(settingsLine({ cameraMoves: true, actionBoost: false })).toBe('[SETTINGS]: camera_moves=on | action_boost=off');
    expect(settingsLine({ captions: true })).toBe('[SETTINGS]: captions=on');
    expect(mergeScriptSettings({ actionBoost: true }, { actionBoost: false })).toEqual({ actionBoost: false });
  });
});
