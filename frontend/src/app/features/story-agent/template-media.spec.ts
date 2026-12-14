import { parseComedyScript, SAMPLE_SPOOF, scriptGuide } from './comedy-script';
import { base64ToBytes, bytesToBase64, mediaSection, readTemplate, SCRIPT_MARKER } from './template-media';

describe('the template carries recordings and pictures', () => {
  const take = { kind: 'take' as const, key: 's1-l0', type: 'audio/webm;codecs=opus', base64: bytesToBase64(new Uint8Array([1, 2, 250, 255])) };
  const picture = { kind: 'backdrop' as const, key: '2', type: 'image/png', base64: bytesToBase64(new Uint8Array([137, 80, 78, 71])) };

  it('gives back the script and every recording and picture from a downloaded template', () => {
    const file = `${scriptGuide()}\n\n${SCRIPT_MARKER}\n(Paste this back into AnimStudio, or give it to any tool.)\n\n${SAMPLE_SPOOF}\n${mediaSection([take, picture])}`;
    const read = readTemplate(file.replace(/\n/g, '\r\n'));
    expect(read.template).toBe(true);
    expect(read.script).toBe(SAMPLE_SPOOF.trim());
    expect(read.media).toEqual([take, picture]);
    expect([...base64ToBytes(read.media[0].base64)]).toEqual([1, 2, 250, 255]);
  });

  it('carries a character\'s imported picture and 3D model by their name, and refuses one of the wrong kind', () => {
    const face = { kind: 'character' as const, key: 'एसपी शेखावत', type: 'image/png', base64: bytesToBase64(new Uint8Array([137, 80, 78, 71])) };
    const body = { kind: 'model' as const, key: 'raju', type: 'model/gltf-binary', base64: bytesToBase64(new Uint8Array([0x67, 0x6c, 0x54, 0x46])) };
    const text = `[Raju]: Hi\n${mediaSection([face, body])}[MEDIA]: model | raju | image/png | AAAA\n[MEDIA]: character | a/b | image/png | AAAA\n[MEDIA]: character | raju | text/html | AAAA`;
    const read = readTemplate(text);
    expect(read.media).toEqual([face, body]);
    expect(read.script).toBe('[Raju]: Hi');
    expect(mediaSection([face, body])).toContain('uploaded pictures and models (2)');
  });

  it('reads a plain script with its [MEDIA] lines, skipping broken ones, and the story ignores them', () => {
    const script = `[CAST]: Pappu | youth\n[SCENE]: street\n[Pappu]: (happy) Hello!\n${mediaSection([take])}[MEDIA]: take | nope | audio/webm | AAAA\n[MEDIA]: backdrop | 3 | text/html | AAAA`;
    const read = readTemplate(script);
    expect(read.template).toBe(false);
    expect(read.media).toEqual([take]);
    expect(read.script).toBe('[CAST]: Pappu | youth\n[SCENE]: street\n[Pappu]: (happy) Hello!');
    const parsed = parseComedyScript(script);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.scenes[0].lines!.map((l) => l.speaker)).toEqual(['Pappu']);
  });

  it('adds no section when there is nothing to carry', () => {
    expect(mediaSection([])).toBe('');
  });
});
