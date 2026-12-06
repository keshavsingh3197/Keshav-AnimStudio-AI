import { describe, expect, it } from 'vitest';

import { EFFECT_SCOPES, scopeForComedyTone } from '../../core/models/effects.models';
import { COMEDY_TONE_OPTIONS } from '../story-agent/comedy-templates';
import { REACTION_PRESETS, reactionsForScope } from './reaction-graphic';
import {
  generateStudioSfxFile,
  STUDIO_GRAPHIC_TEMPLATES,
  STUDIO_SFX_PRESETS,
  STUDIO_VIDEO_PRESETS,
} from './studio-effect-generators';

const SERVER_TAG_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u;

describe('reaction-graphic catalog', () => {
  it('provides a rich catalog of unique reactions including love, laugh, roast and comedy styles', () => {
    expect(REACTION_PRESETS.length).toBeGreaterThanOrEqual(30);

    const ids = new Set(REACTION_PRESETS.map((p) => p.id));
    const names = new Set(REACTION_PRESETS.map((p) => p.name.toLowerCase()));
    expect(ids.size).toBe(REACTION_PRESETS.length);
    expect(names.size).toBe(REACTION_PRESETS.length);

    const lovePack = reactionsForScope('love-romance');
    expect(lovePack.map((p) => p.id)).toEqual(
      expect.arrayContaining(['love', 'flying_kiss', 'heartbreak', 'shy_blush', 'hug_wholesome']),
    );
  });

  it('satisfies server EffectRules limits for name, details, scopes and tags on every reaction preset', () => {
    const validScopeIds = new Set(EFFECT_SCOPES.map((s) => s.id));

    for (const preset of REACTION_PRESETS) {
      expect(preset.name.trim().length, preset.id).toBeGreaterThan(0);
      expect(preset.name.length, preset.id).toBeLessThanOrEqual(80);

      expect(preset.description.trim().length, preset.id).toBeGreaterThan(15);
      expect(preset.description.length, preset.id).toBeLessThanOrEqual(240);

      expect(preset.scopes.length, preset.id).toBeGreaterThanOrEqual(1);
      expect(preset.scopes.length, preset.id).toBeLessThanOrEqual(8);
      for (const sc of preset.scopes) {
        expect(validScopeIds.has(sc), `${preset.id}:${sc}`).toBe(true);
        expect(sc.length).toBeLessThanOrEqual(32);
        expect(SERVER_TAG_PATTERN.test(sc), `${preset.id}:${sc}`).toBe(true);
      }

      expect(preset.tags.length, preset.id).toBeGreaterThanOrEqual(4);
      expect(preset.tags.length, preset.id).toBeLessThanOrEqual(12);
      expect(new Set(preset.tags).size, `${preset.id} duplicate tags`).toBe(preset.tags.length);
      for (const tag of preset.tags) {
        expect(tag, `${preset.id}:${tag}`).toBe(tag.toLowerCase());
        expect(tag.length, `${preset.id}:${tag}`).toBeLessThanOrEqual(32);
        expect(SERVER_TAG_PATTERN.test(tag), `${preset.id}:${tag}`).toBe(true);
      }
    }
  });

  it('covers every comedy tone option with multiple scoped reactions', () => {
    for (const option of COMEDY_TONE_OPTIONS) {
      const scope = scopeForComedyTone(option.id);
      const matches = reactionsForScope(scope);
      expect(matches.length, `comedy tone ${option.id} -> scope ${scope}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('studio-effect-generators metadata & SFX synthesis', () => {
  it('assigns valid details, scopes and tags to every graphic, SFX and animated clip preset', () => {
    for (const g of STUDIO_GRAPHIC_TEMPLATES) {
      expect(g.description.length).toBeGreaterThan(10);
      expect(g.description.length).toBeLessThanOrEqual(240);
      expect(g.scopes.length).toBeGreaterThanOrEqual(1);
      expect(g.tags.length).toBeLessThanOrEqual(11); // +1 theme tag on upload
    }
    for (const v of STUDIO_VIDEO_PRESETS) {
      expect(v.description.length).toBeGreaterThan(10);
      expect(v.description.length).toBeLessThanOrEqual(240);
      expect(v.scopes.length).toBeGreaterThanOrEqual(1);
      expect(v.tags.length).toBeLessThanOrEqual(11); // +1 theme tag on upload
    }
    expect(STUDIO_VIDEO_PRESETS.some((v) => v.id === 'anim-hearts' && v.category === 'Reaction')).toBe(true);
    expect(STUDIO_VIDEO_PRESETS.some((v) => v.id === 'anim-laugh-burst' && v.category === 'Reaction')).toBe(true);

    for (const s of STUDIO_SFX_PRESETS) {
      expect(s.description.length).toBeGreaterThan(10);
      expect(s.description.length).toBeLessThanOrEqual(240);
      expect(s.scopes.length).toBeGreaterThanOrEqual(1);
      expect(s.tags.length).toBeLessThanOrEqual(11); // +1 'sfx' tag on upload
      const file = generateStudioSfxFile(s.id);
      expect(file.type).toBe('audio/wav');
      expect(file.size).toBeGreaterThan(44);
    }
  });
});
