import {
  artworkBrief, artworkPlaces, checkBackdropPicture, checkCharacterPicture, looksLikeGlb, matchArtwork, safeFileName,
} from './artwork-pack';

const cast = [{ name: 'Raju', role: 'youth', look: 'blue shirt' }, { name: 'एसपी साहब', role: 'police', look: 'khaki' }];
const scenes = [
  { number: 1, headline: 'checkpost', mood: 'night' }, { number: 2, headline: 'jungle clearing', mood: 'day' }, { number: 3, headline: 'Jungle Clearing', mood: 'day' },
];

/** A picture w x h on `bg`, with a solid box of the figure's colour from (x0, y0) to (x1, y1). */
function picture(w: number, h: number, bg: [number, number, number, number], box: [number, number, number, number] | null): Uint8ClampedArray {
  const p = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = box && x >= box[0] && x < box[2] && y >= box[1] && y < box[3];
      p.set(inside ? [40, 90, 200, 255] : bg, (y * w + x) * 4);
    }
  }
  return p;
}

describe('artwork pack', () => {
  it('tells each picked file its character or scene from its name', () => {
    const { matched, unmatched } = matchArtwork([
      'character - Raju.png', 'char_2.webp', 'character - एसपी साहब.glb', 'place - jungle clearing.jpg', 'scene 3.png',
      'checkpost.png', 'notes.txt', 'character - Nobody.png', 'scene 9.png', 'C:\\art\\Raju.glb',
    ], cast, scenes);
    expect(matched).toEqual([
      { file: 'character - Raju.png', kind: 'character', name: 'Raju' },
      { file: 'char_2.webp', kind: 'character', name: 'एसपी साहब' },
      { file: 'character - एसपी साहब.glb', kind: 'model', name: 'एसपी साहब' },
      // The place's picture goes to scene 2 only: scene 3 has a picture of its own.
      { file: 'place - jungle clearing.jpg', kind: 'backdrop', scene: 2 },
      { file: 'scene 3.png', kind: 'backdrop', scene: 3 },
      { file: 'checkpost.png', kind: 'backdrop', scene: 1 },
      { file: 'C:\\art\\Raju.glb', kind: 'model', name: 'Raju' },
    ]);
    expect(unmatched).toEqual(['notes.txt', 'character - Nobody.png', 'scene 9.png']);
  });

  it('lists each place once and writes a sheet with a prompt and a file name for everyone and everywhere', () => {
    expect(artworkPlaces(scenes)).toEqual([{ place: 'checkpost', scenes: [1], mood: 'night' }, { place: 'jungle clearing', scenes: [2, 3], mood: 'day' }]);
    const two = artworkBrief('My film', cast, scenes, '2d');
    expect(two).toContain('File: character - Raju.png');
    expect(two).toContain('File: character - एसपी साहब.png');
    expect(two).toContain('File: place - jungle clearing.png');
    expect(two).toContain('(scenes 2, 3)');
    expect(two).toContain('plain pure white background');
    expect(two).not.toContain('.glb');
    const three = artworkBrief('My film', cast, scenes, '3d', false);
    expect(three).toContain('File: character - Raju.glb');
    expect(three).toContain('9:16');
    // Every file name the sheet gives is one the importer understands.
    const names = [...two.matchAll(/File: ([^\n(]+?\.png)/g)].map((m) => m[1].trim());
    expect(matchArtwork(names, cast, scenes).unmatched).toEqual([]);
    expect(safeFileName('SP: "Sir" / <boss>?')).toBe('SP Sir boss');
  });

  it('passes a whole standing character on white or see-through, and says why another will not animate', () => {
    const white: [number, number, number, number] = [255, 255, 255, 255];
    expect(checkCharacterPicture(picture(600, 1000, white, [200, 60, 400, 940]), 600, 1000)).toEqual({ ok: true, problems: [], notes: [] });
    expect(checkCharacterPicture(picture(600, 1000, [0, 0, 0, 0], [200, 60, 400, 940]), 600, 1000).ok).toBe(true);
    // A photo-like background cannot be cut out.
    expect(checkCharacterPicture(picture(600, 1000, [90, 140, 60, 255], [200, 60, 400, 940]), 600, 1000).problems[0]).toContain('not plain white');
    // Feet cut off at the bottom edge.
    expect(checkCharacterPicture(picture(600, 1000, white, [200, 60, 400, 1000]), 600, 1000).problems[0]).toContain('cut off');
    // Lying down, or a group.
    expect(checkCharacterPicture(picture(1000, 600, white, [50, 200, 950, 400]), 1000, 600).problems[0]).toContain('wider than it is tall');
    // Too small to use; small enough to mention.
    expect(checkCharacterPicture(picture(200, 300, white, [60, 20, 140, 280]), 200, 300).ok).toBe(false);
    expect(checkCharacterPicture(picture(400, 600, white, [120, 40, 280, 560]), 400, 600)).toEqual({ ok: true, problems: [], notes: [expect.stringContaining('600 px high')] });
    expect(checkCharacterPicture(picture(600, 1000, white, null), 600, 1000).problems).toEqual(['Nothing is drawn in it.']);
  });

  it('checks a background against the frame, and a model by its first bytes', () => {
    expect(checkBackdropPicture(1920, 1080)).toEqual({ ok: true, problems: [], notes: [] });
    expect(checkBackdropPicture(640, 360).ok).toBe(false);
    expect(checkBackdropPicture(1600, 1600).notes.length).toBe(1);
    expect(checkBackdropPicture(1080, 1920, false).ok).toBe(true);
    expect(looksLikeGlb(new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 9, 9, 9, 9]))).toBe(true);
    expect(looksLikeGlb(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 2, 0, 0, 0, 9, 9, 9, 9]))).toBe(false);
  });
});
