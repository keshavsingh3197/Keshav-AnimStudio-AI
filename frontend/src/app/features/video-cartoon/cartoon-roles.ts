/**
 * Who plays whom, by who they are: a teacher in the video gets the channel's teacher, a schoolboy
 * gets a schoolboy, not just "longest on screen gets the main character".
 *
 * Each character's profile comes from its Vault card (age, description, name). Each person's comes
 * from what can be told without identifying anyone: the AI's reading when there is one (its role,
 * age group and description of the clothes), and how tall they stand next to the others. The place
 * helps too: in a classroom the teacher and the student characters fit best.
 *
 * Then every person gets a different character, the best fit overall. The channel's order still
 * breaks ties, and its main character goes to the person on screen longest when nothing else decides.
 *
 * Pure. Tested in cartoon-roles.spec.ts.
 */
import { CastPick } from './cartoon-cast';
import { FaceTrack } from './cartoon-track';

/** A Vault character, as far as casting needs it. */
export interface CastCharacter {
  readonly id: string;
  readonly name: string;
  readonly description?: string | null;
  readonly age?: number | null;
  readonly gender?: string | null;
  readonly clothes?: string | null;
  readonly aliases?: readonly string[];
}

/** What the AI said about a person, when it read the video. */
export interface PersonReading {
  readonly label?: string;
  readonly role?: string;
  readonly ageGroup?: string;
  readonly description?: string;
}

export interface Profile {
  /** True for a child, false for a grown-up, null when unknown. */
  readonly child: boolean | null;
  readonly female: boolean | null;
  /** The role groups the profile belongs to (ROLES keys). */
  readonly roles: ReadonlySet<string>;
}

/** Words for the same role, so "class teacher" fits "Sharma Sir" and "schoolboy" fits "student". */
const ROLES: Record<string, RegExp> = {
  teacher: /\b(teacher|schoolmaster|master ?ji|masterji|sir|madam|principal|professor|tutor)\b/,
  student: /\b(student|schoolboy|schoolgirl|pupil|school ?kid|classmate)\b/,
  mother: /\b(mother|mom|mum|mummy|maa|mami)\b/,
  father: /\b(father|dad|daddy|papa|pita ?ji)\b/,
  grandmother: /\b(grandmother|granny|grandma|dadi|nani)\b/,
  grandfather: /\b(grandfather|grandpa|dada ?ji|dadaji|nana ?ji)\b/,
  doctor: /\b(doctor|dr)\b/,
  nurse: /\bnurse\b/,
  police: /\b(police|policeman|cop|inspector|constable)\b/,
  shopkeeper: /\b(shopkeeper|seller|vendor|shop owner|dukandar)\b/,
  boss: /\b(boss|manager)\b/,
  friend: /\b(friend|buddy|dost)\b/,
};

const CHILD = /\b(child|kid|boy|girl|schoolboy|schoolgirl|student|baby|toddler|teen(ager)?|son|daughter)\b/;
const GROWN = /\b(man|woman|adult|teacher|schoolmaster|mother|father|grandmother|grandfather|uncle|aunt|wife|husband|old|elderly|lady|gentleman|sir|madam|doctor|nurse|police)\b/;
const FEMALE = /\b(woman|girl|mother|grandmother|wife|aunt|lady|madam|mummy|mom|dadi|nani|sister|daughter|queen|saree|she|her)\b/;
const MALE = /\b(man|boy|father|grandfather|husband|uncle|sir|papa|dad|brother|son|king|schoolboy|moustache|beard|he|his)\b/;

/** Which roles a place calls for. */
const PLACE_ROLES: readonly [RegExp, readonly string[]][] = [
  [/class|school|lecture|tuition/, ['teacher', 'student']],
  [/hospital|clinic/, ['doctor', 'nurse']],
  [/police|station/, ['police']],
  [/shop|market|store|bazaar/, ['shopkeeper']],
  [/office/, ['boss']],
  [/home|house|living|kitchen|bedroom|dining/, ['mother', 'father', 'grandmother', 'grandfather']],
];

function rolesIn(text: string): Set<string> {
  return new Set(Object.entries(ROLES).filter(([, re]) => re.test(text)).map(([k]) => k));
}

/** A character's profile from its card. */
export function characterProfile(c: CastCharacter): Profile {
  const text = [c.name, c.description, c.clothes, ...(c.aliases ?? [])].filter(Boolean).join(' ').toLowerCase();
  const said = /(\d{1,3})[- ]?(year|yr)s?[- ]old/.exec(text);
  const age = c.age ?? (said ? Number(said[1]) : null);
  // The card's own words first: the first role it names says most ("Golu's mother" is a mother).
  const child = age !== null ? age < 16 : CHILD.test(text) && !GROWN.test(firstClause(text)) ? true : GROWN.test(text) ? false : null;
  const gender = (c.gender ?? '').toLowerCase();
  const female = FEMALE.test(firstClause(text)) ? true : MALE.test(firstClause(text)) ? false
    : gender.startsWith('female') ? true : gender.startsWith('male') ? false : null;
  return { child, female, roles: rolesIn(firstClause(text) + ' ' + c.name.toLowerCase()) };
}

/** A person's profile from the AI's reading (null fields when it didn't read the video). */
export function personProfile(reading: PersonReading | null | undefined, tallerThanOthers: boolean | null): Profile {
  const text = [reading?.role, reading?.label, reading?.ageGroup, reading?.description].filter(Boolean).join(' ').toLowerCase();
  const group = (reading?.ageGroup ?? '').toLowerCase();
  const child = /child|kid|teen|young boy|young girl/.test(group) ? true : /adult|elder|old|senior|middle/.test(group) ? false
    : text ? (CHILD.test(text) ? true : GROWN.test(text) ? false : null) : null;
  return {
    child: child ?? (tallerThanOthers === null ? null : !tallerThanOthers),
    female: text ? (FEMALE.test(text) ? true : MALE.test(text) ? false : null) : null,
    roles: rolesIn(text),
  };
}

/** The roles the place calls for ("Classroom" → teacher, student). */
export function placeRoles(place: string | null | undefined): Set<string> {
  const text = (place ?? '').toLowerCase();
  const out = new Set<string>();
  for (const [re, roles] of PLACE_ROLES) if (re.test(text)) roles.forEach((r) => out.add(r));
  return out;
}

/**
 * For each person, true when they stand clearly taller than the others (their head higher in the
 * frame at the same moments), false when clearly shorter, null when it can't be told. A stand-in
 * for grown-up versus child when the AI hasn't read the video.
 */
export function relativeHeights(tracks: readonly FaceTrack[]): Map<number, boolean | null> {
  const out = new Map<number, boolean | null>(tracks.map((t) => [t.id, null]));
  if (tracks.length < 2) return out;
  const top = new Map<number, number>();
  for (const t of tracks) {
    // Head tops over time, one per 0.25 s, so two people are compared at the same moments.
    for (const s of t.samples) top.set(t.id * 100000 + Math.round(s.t * 4), s.cy - s.h * 0.5);
  }
  const lead = new Map<number, number[]>(tracks.map((t) => [t.id, []]));
  for (const a of tracks) {
    for (const b of tracks) {
      if (a.id >= b.id) continue;
      let sum = 0, n = 0, size = 0;
      for (const s of a.samples) {
        const other = top.get(b.id * 100000 + Math.round(s.t * 4));
        if (other === undefined) continue;
        sum += other - (s.cy - s.h * 0.5);
        size += s.h;
        n++;
      }
      if (n < 8) continue;
      // Positive: a's head is higher. Counted when it is more than a fifth of a face.
      const gap = sum / n / Math.max(1e-6, size / n);
      if (Math.abs(gap) < 0.2) continue;
      lead.get(a.id)!.push(Math.sign(gap));
      lead.get(b.id)!.push(-Math.sign(gap));
    }
  }
  for (const [id, signs] of lead) {
    if (!signs.length) continue;
    if (signs.every((s) => s > 0)) out.set(id, true);
    else if (signs.every((s) => s < 0)) out.set(id, false);
  }
  return out;
}

/** How well a character fits a person (higher is better). */
export function fit(person: Profile, character: Profile, place: ReadonlySet<string>): number {
  let score = 0;
  if (person.child !== null && character.child !== null) score += person.child === character.child ? 3 : -3;
  if (person.female !== null && character.female !== null) score += person.female === character.female ? 2 : -2;
  for (const r of person.roles) if (character.roles.has(r)) score += 3;
  for (const r of character.roles) if (place.has(r)) score += 1;
  return score;
}

/**
 * Every person gets a different character, the best fit overall. `people` are in order of how
 * much they matter (screen time, speech), so the main character goes to the first when the fits
 * tie; `order` is the channel's cast, main first, and breaks the remaining ties.
 */
export function castByRole(
  people: readonly { readonly trackIds: readonly number[]; readonly profile: Profile }[],
  order: readonly string[], characters: readonly CastCharacter[], place: string | null | undefined,
): CastPick[] {
  const byId = new Map(characters.map((c) => [c.id, c]));
  const pool = order.filter((id) => byId.has(id));
  const profiles = new Map(pool.map((id) => [id, characterProfile(byId.get(id)!)]));
  const wanted = placeRoles(place);
  const score = (p: number, id: string) => {
    const i = pool.indexOf(id);
    // The channel order: a small nudge, and the main character for the person who matters most.
    return fit(people[p].profile, profiles.get(id)!, wanted) - i * 0.05 + (i === 0 && p === 0 ? 0.5 : 0);
  };

  const n = Math.min(people.length, pool.length);
  let best: string[] = [];
  let bestScore = -Infinity;
  if (n <= 6 && pool.length <= 10) {
    // Every way of giving the first n people different characters.
    const used = new Set<string>();
    const pick: string[] = [];
    const walk = (p: number, total: number) => {
      if (p === n) {
        if (total > bestScore + 1e-9) {
          bestScore = total;
          best = [...pick];
        }
        return;
      }
      for (const id of pool) {
        if (used.has(id)) continue;
        used.add(id);
        pick.push(id);
        walk(p + 1, total + score(p, id));
        pick.pop();
        used.delete(id);
      }
    };
    walk(0, 0);
  } else {
    const used = new Set<string>();
    for (let p = 0; p < n; p++) {
      const id = pool.filter((c) => !used.has(c)).reduce((a, b) => (score(p, b) > score(p, a) ? b : a));
      used.add(id);
      best.push(id);
    }
  }
  const out: CastPick[] = [];
  people.forEach((person, p) => person.trackIds.forEach((trackId) => out.push({ trackId, characterId: best[p] ?? null })));
  return out;
}

/** "Golu's strict class teacher, a 55-year-old…" → "golu's strict class teacher": what the card says first. */
function firstClause(text: string): string {
  return text.split(/[,.;(]/)[0];
}
