import { FaceTrack } from './cartoon-track';
import { castByRole, characterProfile, personProfile, placeRoles, relativeHeights } from './cartoon-roles';

const cast = [
  { id: 'golu', name: 'Golu', description: 'Cheeky 10-year-old Indian schoolboy, big round head' },
  { id: 'mummy', name: 'Mummy', description: "Golu's mother, a 35-year-old Indian homemaker", gender: 'male deity' },
  { id: 'papa', name: 'Papa', description: "Golu's father, a 40-year-old Indian office clerk" },
  { id: 'chintu', name: 'Chintu', description: "Golu's best friend, a thin tall 10-year-old Indian schoolboy" },
  { id: 'dadi', name: 'Dadi', description: "Golu's grandmother, a 70-year-old Indian dadi" },
  { id: 'sharma', name: 'Sharma Sir', description: "Golu's strict class teacher, a 55-year-old Indian schoolmaster" },
];
const order = cast.map((c) => c.id);

/** A person standing still with their face at height cy for 10 s. */
function person(id: number, cx: number, cy: number): FaceTrack {
  const samples = [];
  for (let t = 0; t < 10; t += 0.1) samples.push({ t, cx, cy, w: 0.12, h: 0.15, roll: 0, mouthOpen: 0, blink: 0, body: null, seenFace: true });
  return { id, samples, talking: samples.map(() => false), shut: samples.map(() => false), firstT: 0, lastT: 9.9, screenTime: 10 - id * 0.5, meanX: cx, faceShare: 1 };
}

describe('cast by role', () => {
  it('reads who a character is from its card', () => {
    expect(characterProfile(cast[0])).toMatchObject({ child: true, female: false });
    // The card's words beat a wrong gender field.
    expect(characterProfile(cast[1])).toMatchObject({ child: false, female: true });
    expect(characterProfile(cast[5]).roles.has('teacher')).toBe(true);
    expect(characterProfile(cast[0]).roles.has('student')).toBe(true);
  });

  it('tells the taller person from the shorter one', () => {
    const h = relativeHeights([person(1, 0.4, 0.27), person(2, 0.7, 0.34)]);
    expect(h.get(1)).toBe(true);
    expect(h.get(2)).toBe(false);
    expect(relativeHeights([person(1, 0.4, 0.3), person(2, 0.7, 0.305)]).get(1)).toBeNull();
  });

  it('casts the teacher and the student of a classroom, not the main character on whoever talks most', () => {
    const tracks = [person(1, 0.4, 0.27), person(2, 0.7, 0.34)];
    const heights = relativeHeights(tracks);
    const people = tracks.map((t) => ({ trackIds: [t.id], profile: personProfile(null, heights.get(t.id) ?? null) }));
    const picks = castByRole(people, order, cast, 'Classroom Desi School Classroom Chalkboard');
    expect(picks).toEqual([{ trackId: 1, characterId: 'sharma' }, { trackId: 2, characterId: 'golu' }]);
  });

  it('follows the AI reading of each person', () => {
    const people = [
      { trackIds: [1], profile: personProfile({ role: 'mother', ageGroup: 'adult', description: 'woman in a saree' }, null) },
      { trackIds: [2], profile: personProfile({ role: 'son', ageGroup: 'child', description: 'boy in a school uniform' }, null) },
    ];
    expect(castByRole(people, order, cast, 'Living room').map((p) => p.characterId)).toEqual(['mummy', 'golu']);
  });

  it('keeps the channel order when nothing is known', () => {
    const people = [1, 2].map((id) => ({ trackIds: [id], profile: personProfile(null, null) }));
    expect(castByRole(people, order, cast, null).map((p) => p.characterId)).toEqual(['golu', 'mummy']);
    expect(placeRoles('A classroom with a whiteboard').has('teacher')).toBe(true);
  });
});
