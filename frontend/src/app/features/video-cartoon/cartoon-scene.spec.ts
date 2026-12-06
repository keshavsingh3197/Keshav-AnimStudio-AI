import { backgroundName, backgroundPrompt, pickBackground } from './cartoon-scene';

const bg = (assetId: string, name: string, settingTag: string | null, portrait = true) =>
  ({ assetId, name, settingTag, width: portrait ? 768 : 1344, height: portrait ? 1344 : 768 });

describe('cartoon scene', () => {
  const vault = [
    bg('a', 'Royal Palace', 'PalaceCourt'),
    bg('b', 'Sofa set wide', 'LivingRoom', false),
    bg('c', 'Golu Home Living Room [LivingRoom]', null),
    bg('d', 'School', 'Classroom'),
  ];

  it('prefers a background named for the main character, then a tagged one', () => {
    expect(pickBackground(vault, 'LivingRoom', 'Golu')?.assetId).toBe('c');
    expect(pickBackground(vault, 'LivingRoom', null)?.assetId).toBe('b');
    expect(pickBackground(vault, 'classroom', 'Golu')?.assetId).toBe('d');
  });

  it('finds nothing for a setting the vault has no background for, or no setting', () => {
    expect(pickBackground(vault, 'Kitchen', 'Golu')).toBeNull();
    expect(pickBackground(vault, null, 'Golu')).toBeNull();
  });

  it('builds an empty 2D cartoon background prompt and a tagged name', () => {
    const scene = { available: true, setting: 'Kitchen', settingLabel: 'Home Kitchen', timeOfDay: 'Day', place: 'a small kitchen with a gas stove' };
    const prompt = backgroundPrompt(scene);
    expect(prompt).toContain('Flat 2D cartoon background of a small kitchen with a gas stove');
    expect(prompt).toContain('No people');
    expect(backgroundName(scene, 'Golu')).toBe('Golu Home Kitchen [Kitchen]');
  });
});
