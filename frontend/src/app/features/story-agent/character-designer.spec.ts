import { toonSpec } from '../video-cartoon/cartoon-toon';
import { parseComedyScript } from './comedy-script';
import { NEW_DESIGN, castLine, cleanName, designFrom, designLook, withCastLine } from './character-designer';

describe('character designer', () => {
  const hero = {
    ...NEW_DESIGN, name: 'Raja', skin: 'dark' as const, hair: 'long' as const, face: 'beard' as const, top: 'open-shirt-vest' as const,
    topColour: 'blue', vestColour: 'white', bottom: 'lungi' as const, bottomColour: 'black', chain: true, voice: 'man',
  };

  it('writes a [CAST] line both styles read the same way', () => {
    const line = castLine(hero);
    expect(line).toBe('[CAST]: Raja | youth | dark skin, long wavy hair, full beard, blue open shirt, white vest, black lungi, gold chain | voice=man');
    const script = parseComedyScript(`[TITLE]: T\n${line}\n[SCENE]: street\n[Raja]: Hello`);
    const cast = script.cast[0];
    expect(cast.name).toBe('Raja');
    expect(cast.voice).toBe('man');
    const spec = toonSpec(cast.name, cast.role, cast.look);
    expect(spec.skin).toBe('#8d5524');
    expect(spec.top).toBe('#2563eb');
    expect(spec.inner).toBe('#f8fafc');
    expect(spec.bottom).toBe('#1f2937');
    expect(spec.extras).toEqual(expect.arrayContaining(['longhair', 'beard', 'openshirt', 'vest', 'lungi', 'chain']));
  });

  it('dresses police in uniform and reads a line back into a design', () => {
    expect(designLook({ ...NEW_DESIGN, role: 'police', hair: 'bald', face: 'moustache' })).toBe('bald, big moustache, khaki uniform, olive trousers, cap');
    const back = designFrom('Raja', 'youth', designLook(hero), 'man');
    expect(back).toMatchObject({ skin: 'dark', hair: 'long', face: 'beard', top: 'open-shirt-vest', topColour: 'blue', bottom: 'lungi', bottomColour: 'black', chain: true, voice: 'man' });
    expect(designFrom('Don', 'don', 'black sunglasses, white kurta').eyes).toBe('sunglasses');
    expect(designFrom('Don', 'don', 'black sunglasses, white kurta').role).toBe('boss');
  });

  it('keeps names safe for the script and puts the line in the right place', () => {
    expect(cleanName(' [Pushpa] | Raj: ')).toBe('Pushpa Raj');
    const script = '[TITLE]: T\n[STYLE]: 3D\n[CAST]: Raja | youth | red shirt\n[SCENE]: street\n[Raja]: Hi';
    expect(withCastLine(script, '[CAST]: Raja | youth | blue shirt', 'raja')).toBe(script.replace('red shirt', 'blue shirt'));
    expect(withCastLine(script, '[CAST]: Bhau | don | white kurta', 'Bhau').split('\n')[3]).toBe('[CAST]: Bhau | don | white kurta');
    expect(withCastLine('[TITLE]: T\n[STYLE]: 2D\n[SCENE]: x', '[CAST]: A | youth | x', 'A').split('\n')[2]).toBe('[CAST]: A | youth | x');
  });
});
