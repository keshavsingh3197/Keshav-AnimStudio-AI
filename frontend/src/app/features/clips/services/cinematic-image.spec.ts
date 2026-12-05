import {
  DEFAULT_CINEMATIC,
  IMAGE_MOTIONS,
  IMAGE_MOTION_DEFAULT,
  IMAGE_MOTION_MAX,
  IMAGE_MOTION_MIN,
  CinematicImage,
  autoMotion,
  cameraAt,
  cameraTransform,
  cameraTransformCentered,
  cinemaBarPercent,
  cinematicFields,
  cinematicOf,
  isPlainShot,
  lookFilter,
} from './cinematic-image';

const shot = (overrides: Partial<CinematicImage> = {}): CinematicImage => ({ ...DEFAULT_CINEMATIC, ...overrides });

describe('cameraAt', () => {
  it('pushes in from the whole picture to the full intensity', () => {
    expect(cameraAt(shot(), 0, 0).z).toBe(1);
    expect(cameraAt(shot(), 1, 0).z).toBeCloseTo(1 + IMAGE_MOTION_DEFAULT);
  });

  it('eases by default and moves evenly when linear', () => {
    expect(cameraAt(shot(), 0.5, 0).z).toBeCloseTo(1.075);
    expect(cameraAt(shot(), 0.25, 0).z).toBeCloseTo(1 + 0.15 * 0.15625);
    expect(cameraAt(shot({ easing: 'linear' }), 0.25, 0).z).toBeCloseTo(1 + 0.15 * 0.25);
  });

  it('pulls out the opposite way', () => {
    expect(cameraAt(shot({ motion: 'zoom-out' }), 0, 0).z).toBeCloseTo(1.15);
    expect(cameraAt(shot({ motion: 'zoom-out' }), 1, 0).z).toBeCloseTo(1);
  });

  it('pans across the whole travel', () => {
    expect(cameraAt(shot({ motion: 'pan-left' }), 0, 0).cx).toBe(1);
    expect(cameraAt(shot({ motion: 'pan-left' }), 1, 0).cx).toBe(0);
    expect(cameraAt(shot({ motion: 'pan-right' }), 1, 0).cx).toBe(1);
    expect(cameraAt(shot({ motion: 'pan-up' }), 0, 0).cy).toBe(1);
    expect(cameraAt(shot({ motion: 'pan-down' }), 1, 0).cy).toBe(1);
  });

  it('drifts from the mirror of the focus point onto it', () => {
    const drift = shot({ motion: 'drift', focusX: 80, focusY: 30 });
    expect(cameraAt(drift, 0, 0)).toEqual({ z: expect.closeTo(1.075), cx: expect.closeTo(0.2), cy: expect.closeTo(0.7) });
    expect(cameraAt(drift, 1, 0)).toEqual({ z: expect.closeTo(1.15), cx: expect.closeTo(0.8), cy: expect.closeTo(0.3) });
  });

  it('breathes in and back out once', () => {
    const breathe = shot({ motion: 'breathe' });
    expect(cameraAt(breathe, 0, 0).z).toBeCloseTo(1);
    expect(cameraAt(breathe, 0.5, 0).z).toBeCloseTo(1.15);
    expect(cameraAt(breathe, 1, 0).z).toBeCloseTo(1);
  });

  it('keeps a handheld sway inside the picture', () => {
    for (let t = 0; t < 30; t += 0.37) {
      const { cx, cy } = cameraAt(shot({ motion: 'handheld' }), 0.5, t);
      expect(cx).toBeGreaterThanOrEqual(0);
      expect(cx).toBeLessThanOrEqual(1);
      expect(cy).toBeGreaterThanOrEqual(0);
      expect(cy).toBeLessThanOrEqual(1);
    }
  });

  it('shows the whole picture for a still', () => {
    expect(cameraAt(shot({ motion: 'none' }), 0.7, 3)).toEqual({ z: 1, cx: 0.5, cy: 0.5 });
  });
});

describe('camera transforms', () => {
  it('moves a top-left-origin box to the camera window', () => {
    expect(cameraTransform(shot(), 1, 0)).toBe('translate(-7.500%, -7.500%) scale(1.1500)');
  });

  it('clamps progress outside 0-1', () => {
    expect(cameraTransform(shot(), 2, 0)).toBe(cameraTransform(shot(), 1, 0));
    expect(cameraTransform(shot(), -1, 0)).toBe(cameraTransform(shot(), 0, 0));
  });

  it('for a centred box, only moves when the focus is off centre, and is empty at no zoom', () => {
    expect(cameraTransformCentered(shot(), 1, 0)).toBe('translate(0.000%, 0.000%) scale(1.1500)');
    expect(cameraTransformCentered(shot({ focusX: 100 }), 1, 0)).toBe('translate(-7.500%, 0.000%) scale(1.1500)');
    expect(cameraTransformCentered(shot(), 0, 0)).toBe('');
  });
});

describe('reading and writing a shot on a clip', () => {
  it('is no shot when nothing is asked for', () => {
    expect(cinematicOf(null)).toBeNull();
    expect(cinematicOf(undefined)).toBeNull();
    expect(cinematicOf({})).toBeNull();
    expect(isPlainShot(shot({ motion: 'none' }))).toBe(true);
    expect(isPlainShot(shot({ motion: 'none', grain: true }))).toBe(false);
  });

  it('clamps what it reads into range', () => {
    const read = cinematicOf({ motion: 'pan-left', motionIntensity: 9, focusX: -5, motionEasing: 'linear' })!;

    expect(read.intensity).toBe(IMAGE_MOTION_MAX);
    expect(read.focusX).toBe(0);
    expect(read.focusY).toBe(50);
    expect(read.easing).toBe('linear');
    expect(read.look).toBe('none');
    expect(cinematicOf({ motion: 'zoom-in', motionIntensity: 0 })!.intensity).toBe(IMAGE_MOTION_MIN);
  });

  it('writes a still for no shot, and a bad intensity as the default', () => {
    expect(cinematicFields(null)).toMatchObject({ motion: 'none', motionIntensity: IMAGE_MOTION_DEFAULT, focusX: 50, focusY: 50 });
    expect(cinematicFields(shot({ intensity: Number.NaN })).motionIntensity).toBe(IMAGE_MOTION_DEFAULT);
  });

  it('round-trips through the clip fields', () => {
    const original = shot({ motion: 'drift', intensity: 0.3, focusX: 20, focusY: 70, look: 'noir', vignette: true, cinemaBars: true });
    expect(cinematicOf(cinematicFields(original))).toEqual(original);
  });
});

describe('auto motion', () => {
  it('cycles through varied moves without repeating one back to back', () => {
    expect(autoMotion(0)).toBe('zoom-in');
    expect(autoMotion(10)).toBe(autoMotion(0));
    for (let i = 1; i < 40; i++) expect(autoMotion(i)).not.toBe(autoMotion(i - 1));
  });

  it('offers each move once', () => {
    const ids = IMAGE_MOTIONS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('looks and bars', () => {
  it('has a CSS stand-in for each grade and none for the original', () => {
    expect(lookFilter('noir')).toContain('grayscale(1)');
    expect(lookFilter('none')).toBe('none');
  });

  it('letterboxes a wide frame to 2.39:1 and uses 8% bars otherwise', () => {
    expect(cinemaBarPercent(1920, 1080)).toBeCloseTo(12.81, 2);
    expect(cinemaBarPercent(1080, 1920)).toBe(8);
    expect(cinemaBarPercent(1080, 1080)).toBe(8);
    expect(cinemaBarPercent(3000, 1000)).toBe(0);
  });
});
