/**
 * The character designer's choices and the script's [CAST] line they make. The [CAST] line stays the one
 * source of truth: the designer writes plain look words ("dark skin, long hair, full beard, blue open shirt,
 * white vest, black lungi, gold chain") that the 2D cartoons (cartoon-toon.ts) and the 3D people
 * (movie-actors.ts) both read, so a character designed here looks the same in both styles, in the
 * downloaded template and in any tool that writes the script.
 * Pure. Tested in character-designer.spec.ts.
 */

export type DesignRole = 'youth' | 'child' | 'woman' | 'elder' | 'police' | 'boss' | 'monkey';
export type DesignSkin = 'any' | 'fair' | 'medium' | 'dark';
export type DesignHair = 'short' | 'long' | 'curly' | 'bald' | 'pigtails';
export type DesignFace = 'none' | 'stubble' | 'moustache' | 'beard' | 'beard-moustache';
export type DesignEyes = 'none' | 'glasses' | 'sunglasses';
export type DesignTop = 'shirt' | 'open-shirt-vest' | 'open-shirt' | 'vest' | 'kurta' | 'hoodie' | 'uniform' | 'saree' | 'shirtless';
export type DesignBottom = 'trousers' | 'jeans' | 'lungi';

export interface CharacterDesign {
  readonly name: string;
  readonly role: DesignRole;
  readonly skin: DesignSkin;
  readonly hair: DesignHair;
  /** A colour word, or '' for the role's usual colour. */
  readonly hairColour: string;
  readonly face: DesignFace;
  readonly eyes: DesignEyes;
  readonly unibrow: boolean;
  readonly top: DesignTop;
  readonly topColour: string;
  readonly vestColour: string;
  readonly bottom: DesignBottom;
  readonly bottomColour: string;
  readonly chain: boolean;
  readonly cap: boolean;
  readonly tilak: boolean;
  readonly teeth: boolean;
  /** A voice preset id ('' for the role's usual voice). */
  readonly voice: string;
  /** Anything else, written as it is at the end of the look. */
  readonly extra: string;
}

/** Colour words both styles understand. */
export const DESIGN_COLOURS: readonly string[] = [
  'red', 'maroon', 'orange', 'saffron', 'mustard', 'yellow', 'green', 'olive', 'teal', 'blue', 'navy', 'purple',
  'pink', 'white', 'cream', 'grey', 'black', 'brown', 'khaki',
];
export const HAIR_COLOUR_WORDS: readonly string[] = ['black', 'brown', 'grey', 'white', 'golden', 'red'];

export const ROLE_LABELS: Record<DesignRole, string> = {
  youth: 'Young man', child: 'Child', woman: 'Woman', elder: 'Elder', police: 'Police officer', boss: 'Boss / don', monkey: 'Monkey',
};

export const NEW_DESIGN: CharacterDesign = {
  name: 'New hero', role: 'youth', skin: 'medium', hair: 'short', hairColour: '', face: 'none', eyes: 'none', unibrow: false,
  top: 'shirt', topColour: 'blue', vestColour: 'white', bottom: 'trousers', bottomColour: 'black',
  chain: false, cap: false, tilak: false, teeth: false, voice: '', extra: '',
};

const NAME = /^[^\[\]|:\n]{1,40}$/;

/** A name the script can use: no brackets, bars, colons or new lines, at most 40 characters. */
export function cleanName(name: string): string {
  return name.replace(/[\[\]|:\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}

function colour(word: string, allowed: readonly string[], fallback: string): string {
  const w = word.trim().toLowerCase();
  return allowed.includes(w) ? w : fallback;
}

/** The look words for a design, in the order the cartoons read them (shirt colour first, then what is worn below). */
export function designLook(d: CharacterDesign): string {
  const words: string[] = [];
  if (d.skin === 'fair') words.push('fair skin');
  else if (d.skin === 'dark') words.push('dark skin');
  const hairColour = d.hairColour ? `${colour(d.hairColour, HAIR_COLOUR_WORDS, 'black')} hair` : '';
  if (d.hair === 'long') words.push('long wavy hair');
  else if (d.hair === 'curly') words.push('curly hair');
  else if (d.hair === 'bald') words.push('bald');
  else if (d.hair === 'pigtails') words.push('pigtails');
  if (hairColour && d.hair !== 'bald') words.push(hairColour);
  if (d.face === 'stubble') words.push('stubble');
  else if (d.face === 'moustache') words.push('big moustache');
  else if (d.face === 'beard') words.push('full beard');
  else if (d.face === 'beard-moustache') words.push('full beard', 'big moustache');
  if (d.eyes === 'glasses') words.push('glasses');
  else if (d.eyes === 'sunglasses') words.push('black sunglasses');
  if (d.unibrow) words.push('unibrow');
  const top = colour(d.topColour, DESIGN_COLOURS, 'blue');
  const vest = colour(d.vestColour, DESIGN_COLOURS, 'white');
  switch (d.role === 'police' ? 'uniform' : d.top) {
    case 'open-shirt-vest': words.push(`${top} open shirt`, `${vest} vest`); break;
    case 'open-shirt': words.push(`${top} open shirt`); break;
    case 'vest': words.push(`${vest} vest`); break;
    case 'kurta': words.push(`${top} kurta`); break;
    case 'hoodie': words.push(`${top} hoodie`); break;
    case 'uniform': words.push('khaki uniform'); break;
    case 'saree': words.push(`${top} saree`); break;
    case 'shirtless': words.push('shirtless'); break;
    default: words.push(`${top} shirt`);
  }
  const below = colour(d.bottomColour, DESIGN_COLOURS, 'black');
  if (d.role === 'police') words.push('olive trousers');
  else if (d.top === 'saree' && d.role === 'woman') { /* the saree is worn below too */ }
  else words.push(d.bottom === 'lungi' ? `${below} lungi` : d.bottom === 'jeans' ? `${below} jeans` : `${below} trousers`);
  if (d.chain) words.push('gold chain');
  if (d.cap || d.role === 'police') words.push('cap');
  if (d.tilak) words.push('tilak');
  if (d.teeth) words.push('buck teeth');
  const extra = d.extra.replace(/[\[\]|\n\r]+/g, ' ').trim().slice(0, 120);
  if (extra) words.push(extra);
  return words.join(', ');
}

const ROLE_WORD: Record<DesignRole, string> = {
  youth: 'youth', child: 'child', woman: 'woman', elder: 'elder', police: 'police', boss: 'don', monkey: 'monkey',
};

/** The script line for a design: [CAST]: Name | role | look | voice=preset. */
export function castLine(d: CharacterDesign): string {
  const name = cleanName(d.name) || 'New hero';
  const voice = /^[a-z0-9-]{1,30}$/.test(d.voice) ? ` | voice=${d.voice}` : '';
  return `[CAST]: ${name} | ${ROLE_WORD[d.role]} | ${designLook(d)}${voice}`;
}

/** A design read back from a [CAST] line's parts (name, role words, look, voice), as near as the words allow. */
export function designFrom(name: string, roleWords: string, look: string, voice = ''): CharacterDesign {
  const w = `${roleWords} ${look}`.toLowerCase();
  const role: DesignRole = /monkey|bandar/.test(w) ? 'monkey' : /police|inspector|officer|cop|पुलिस/.test(roleWords.toLowerCase()) ? 'police'
    : /boss|king|don|judge|raja/.test(roleWords.toLowerCase()) ? 'boss' : /child|kid|boy|girl/.test(roleWords.toLowerCase()) ? 'child'
      : /woman|lady|mother|wife|queen|sister/.test(roleWords.toLowerCase()) ? 'woman' : /elder|old|uncle|grand|dada/.test(roleWords.toLowerCase()) ? 'elder' : 'youth';
  const find = (re: RegExp) => re.exec(look)?.[1]?.toLowerCase() ?? '';
  const known = (word: string, list: readonly string[], fallback: string) => (list.includes(word) ? word : fallback);
  const top: DesignTop = /shirtless|bare chest/.test(w) ? 'shirtless' : /saree|sari\b/.test(w) ? 'saree' : /open.?shirt/.test(w)
    ? (/\bvest\b|baniyan/.test(w) ? 'open-shirt-vest' : 'open-shirt') : /kurta/.test(w) ? 'kurta' : /hoodie/.test(w) ? 'hoodie'
      : /uniform/.test(w) ? 'uniform' : /\bvest\b|baniyan/.test(w) && !/shirt/.test(w) ? 'vest' : 'shirt';
  const topWord = find(/\b([a-z]+)\s+(?:open\s+)?(?:shirt|kurta|hoodie|saree|t-shirt)\b/i);
  const bottomWord = find(/\b([a-z]+)\s+(?:lungi|jeans|trousers|pants|dhoti)\b/i);
  return {
    name: cleanName(name) || 'New hero',
    role,
    skin: /dark.?skin|dusky|saanwla/.test(w) ? 'dark' : /fair.?skin|gora/.test(w) ? 'fair' : 'medium',
    hair: /\bbald\b|ganja/.test(w) ? 'bald' : /pigtail|choti/.test(w) ? 'pigtails' : /curly|afro/.test(w) ? 'curly' : /long.?hair|wavy hair|messy hair|lambe baal/.test(w) ? 'long' : 'short',
    hairColour: known(find(/\b([a-z]+)\s+hair/i), HAIR_COLOUR_WORDS, ''),
    face: /beard|daadhi/.test(w) && !/light beard/.test(w) ? (/moustache|mustache|mooch/.test(w) ? 'beard-moustache' : 'beard')
      : /moustache|mustache|mooch/.test(w) ? 'moustache' : /stubble|light beard/.test(w) ? 'stubble' : 'none',
    eyes: /sun.?glasses|shades|goggles/.test(w) ? 'sunglasses' : /glasses|specs|chashma/.test(w) ? 'glasses' : 'none',
    unibrow: /unibrow/.test(w),
    top,
    topColour: known(topWord, DESIGN_COLOURS, 'blue'),
    vestColour: known(find(/\b([a-z]+)\s+(?:vest|baniyan)\b/i), DESIGN_COLOURS, 'white'),
    bottom: /lungi|dhoti|mundu/.test(w) ? 'lungi' : /jeans/.test(w) ? 'jeans' : 'trousers',
    bottomColour: known(bottomWord, DESIGN_COLOURS, 'black'),
    chain: /chain/.test(w),
    cap: /\bcap\b|topi/.test(w),
    tilak: /tilak/.test(w),
    teeth: /teeth|buck/.test(w),
    voice: /^[a-z0-9-]{1,30}$/.test(voice) ? voice : '',
    extra: '',
  };
}

/** Whether a name is one the script can use. */
export function isCastName(name: string): boolean {
  return NAME.test(name.trim());
}

/**
 * The script with a character's [CAST] line put in: it replaces the line of the cast member with that name
 * (case ignored), else goes after the last [CAST] line, else after the [TITLE]/[STYLE]/[FORMAT]/[MUSIC] lines.
 */
export function withCastLine(script: string, line: string, name: string): string {
  const lines = script.split('\n');
  const key = cleanName(name).toLowerCase();
  const isCast = (l: string) => /^\s*\[(?:CAST|CHARACTERS?)\]:/i.test(l);
  const nameOf = (l: string) => l.replace(/^\s*\[[^\]]+\]:\s*/, '').split('|')[0].trim().toLowerCase();
  const same = lines.findIndex((l) => isCast(l) && nameOf(l) === key);
  if (same >= 0) {
    lines[same] = line;
    return lines.join('\n');
  }
  let at = -1;
  lines.forEach((l, i) => { if (isCast(l)) at = i; });
  if (at < 0) lines.forEach((l, i) => { if (/^\s*\[(?:TITLE|STYLE|FORMAT|MUSIC|TRAILER|SETTINGS)\]:/i.test(l)) at = i; });
  lines.splice(at + 1, 0, line);
  return lines.join('\n');
}
