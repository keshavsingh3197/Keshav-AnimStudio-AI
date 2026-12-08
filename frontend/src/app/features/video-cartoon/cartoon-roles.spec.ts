import { castByRole, characterProfile, personProfile, placeRoles } from './cartoon-roles';

const cast = [
  { id: 'golu', name: 'Golu', description: 'Cheeky 10-year-old Indian schoolboy, big round head' },
  { id: 'mummy', name: 'Mummy', description: "Golu's mother, a 35-year-old Indian homemaker", gender: 'male deity' },
  { id: 'papa', name: 'Papa', description: "Golu's father, a 40-year-old Indian office clerk" },
  { id: 'chintu', name: 'Chintu', description: "Golu's best friend, a thin tall 10-year-old Indian schoolboy" },
  { id: 'dadi', name: 'Dadi', description: "Golu's grandmother, a 70-year-old Indian dadi" },
  { id: 'sharma', name: 'Sharma Sir', description: "Golu's strict class teacher, a 55-year-old Indian schoolmaster" },
];
const order = cast.map((c) => c.id);

describe('cast by role', () => {
  it('reads who a character is from its card', () => {
    expect(characterProfile(cast[0])).toMatchObject({ child: true, female: false });
    // The card's words beat a wrong gender field.
    expect(characterProfile(cast[1])).toMatchObject({ child: false, female: true });
    expect(characterProfile(cast[5]).roles.has('teacher')).toBe(true);
    expect(characterProfile(cast[0]).roles.has('student')).toBe(true);
  });

  it('casts the teacher and the student of a classroom, not the main character on whoever talks most', () => {
    // Only how tall each one stands is known: the taller one is the grown-up.
    const people = [{ trackIds: [1], profile: personProfile(null, true) }, { trackIds: [2], profile: personProfile(null, false) }];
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
