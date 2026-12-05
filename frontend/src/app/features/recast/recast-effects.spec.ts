import { MAX_SCENE_EFFECTS, effectLabel, toggleEffect } from './recast-effects';

describe('toggleEffect', () => {
  it('turns an effect on for a calm scene', () => {
    expect(toggleEffect(null, 'rain')).toEqual({ ok: true, effects: ['rain'] });
    expect(toggleEffect(undefined, 'fog')).toEqual({ ok: true, effects: ['fog'] });
  });

  it('adds to the end and does not change the list it was given', () => {
    const current = ['rain'];
    expect(toggleEffect(current, 'lightning')).toEqual({ ok: true, effects: ['rain', 'lightning'] });
    expect(current).toEqual(['rain']);
  });

  it('turns an effect off, and the last one off gives null', () => {
    expect(toggleEffect(['rain', 'lightning'], 'rain')).toEqual({ ok: true, effects: ['lightning'] });
    expect(toggleEffect(['rain'], 'rain')).toEqual({ ok: true, effects: null });
  });

  it('refuses a fifth effect with a clear message', () => {
    const full = ['rain', 'dust', 'smoke', 'fog'];
    expect(full.length).toBe(MAX_SCENE_EFFECTS);
    const result = toggleEffect(full, 'snow');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain('up to 4 effects');
    // Turning one off still works when the scene is full.
    expect(toggleEffect(full, 'dust')).toEqual({ ok: true, effects: ['rain', 'smoke', 'fog'] });
  });
});

describe('effectLabel', () => {
  it('shows a friendly label, or the word for an unknown effect', () => {
    expect(effectLabel('rain')).toContain('Rain');
    expect(effectLabel('sparkles')).toBe('sparkles');
  });
});
