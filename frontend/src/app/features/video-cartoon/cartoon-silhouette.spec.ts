import { silhouetteJoints } from './cartoon-silhouette';

/** A w x h RGBA picture, transparent, with the given solid shapes. */
function picture(w: number, h: number, solid: (x: number, y: number) => boolean): Uint8ClampedArray {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const o = (y * w + x) * 4;
      px[o] = px[o + 1] = px[o + 2] = 120;
      px[o + 3] = 255;
    }
  }
  return px;
}

const inRect = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/** A big-headed cartoon kid, 200 x 400: head 0-150, neck, torso 160-270, arms at the sides, two legs. */
const kid = (x: number, y: number): boolean =>
  Math.hypot(x - 100, y - 75) < 72 ||
  inRect(x, y, 90, 145, 110, 162) ||
  inRect(x, y, 60, 160, 140, 270) ||
  inRect(x, y, 40, 165, 54, 265) ||
  inRect(x, y, 146, 165, 160, 265) ||
  inRect(x, y, 66, 270, 94, 395) ||
  inRect(x, y, 106, 270, 134, 395);

describe('silhouette joints', () => {
  it('reads the joints of a big-headed character standing front-on', () => {
    const j = silhouetteJoints(picture(200, 400, kid), 200, 400)!;
    expect(j).not.toBeNull();
    // Head over the neck, shoulders under it, hips where the legs part.
    expect(j.head.y).toBeLessThan(110);
    expect(j.lS.y).toBeGreaterThan(145);
    expect(j.lS.y).toBeLessThan(190);
    expect(j.lH.y).toBeGreaterThan(240);
    expect(j.lH.y).toBeLessThan(275);
    // The character's left is the picture's right.
    expect(j.lS.x).toBeGreaterThan(j.rS.x);
    expect(j.lK.x).toBeGreaterThan(100);
    expect(j.rK.x).toBeLessThan(100);
    // Arms hang outside the torso; knees and ankles go down the legs.
    expect(j.lE.x).toBeGreaterThan(140);
    expect(j.rE.x).toBeLessThan(60);
    expect(j.lK.y).toBeGreaterThan(j.lH.y);
    expect(j.lA.y).toBeGreaterThan(j.lK.y);
    expect(j.lA.y).toBeLessThan(400);
  });

  it('gives up on a picture with no cut-out (a filled card)', () => {
    expect(silhouetteJoints(picture(200, 400, () => true), 200, 400)).toBeNull();
  });

  it('places the legs under a long dress', () => {
    const lady = (x: number, y: number): boolean =>
      Math.hypot(x - 100, y - 75) < 70 ||
      inRect(x, y, 90, 143, 110, 162) ||
      inRect(x, y, 40, 160, 160, 260) ||
      inRect(x, y, 55, 260, 145, 390);
    const j = silhouetteJoints(picture(200, 400, lady), 200, 400)!;
    expect(j).not.toBeNull();
    expect(j.lH.y).toBeGreaterThan(j.lS.y + 40);
    expect(j.lK.y).toBeGreaterThan(j.lH.y);
    expect(j.lA.y).toBeLessThan(392);
    expect(j.lK.x).toBeGreaterThan(j.rK.x);
  });

  it('does not take the gap at the hands for parted legs when the legs stand together', () => {
    const together = (x: number, y: number): boolean =>
      Math.hypot(x - 100, y - 75) < 72 ||
      inRect(x, y, 90, 145, 110, 162) ||
      inRect(x, y, 60, 160, 140, 270) ||
      inRect(x, y, 40, 165, 54, 290) ||
      inRect(x, y, 146, 165, 160, 290) ||
      inRect(x, y, 70, 270, 130, 395);
    const j = silhouetteJoints(picture(200, 400, together), 200, 400)!;
    expect(j).not.toBeNull();
    expect(j.lH.y).toBeGreaterThan(j.lS.y + 40);
    expect(j.lK.y).toBeGreaterThan(j.lH.y);
    expect(j.lK.x).toBeGreaterThan(j.rK.x);
  });

  it('gives up on a chest-up portrait with no legs', () => {
    const bust = (x: number, y: number) => Math.hypot(x - 100, y - 120) < 90 || inRect(x, y, 20, 200, 180, 399);
    expect(silhouetteJoints(picture(200, 400, bust), 200, 400)).toBeNull();
  });
});
