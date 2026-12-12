import { scriptGuide } from './comedy-script';
import { MAX_GUIDE_CHARS, elapsedLabel, videoScriptError, youtubeVideoId } from './own-video-script';

describe('the script guide sent as the prompt', () => {
  it('fits what the server takes, in 2D and 3D', () => {
    for (const style of ['2d', '3d'] as const) {
      const guide = scriptGuide(style);
      expect(guide.length).toBeGreaterThan(200);
      expect(guide.length).toBeLessThanOrEqual(MAX_GUIDE_CHARS);
      expect(guide).toContain('length=');
      expect(guide).toContain('at=');
    }
  });
});

describe('youtubeVideoId', () => {
  it('reads the id from every YouTube video link shape', () => {
    expect(youtubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('https://m.youtube.com/live/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('  dQw4w9WgXcQ  ')).toBe('dQw4w9WgXcQ');
  });

  it('refuses other hosts, look-alikes, userinfo, ports and non-video pages', () => {
    expect(youtubeVideoId('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeVideoId('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeVideoId('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeVideoId('https://youtube.com@evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeVideoId('https://youtube.com:8443/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeVideoId('javascript:alert(1)')).toBeNull();
    expect(youtubeVideoId('https://www.youtube.com/@cartoonsmash')).toBeNull();
    expect(youtubeVideoId('https://www.youtube.com/watch?v=short')).toBeNull();
    expect(youtubeVideoId('')).toBeNull();
    expect(youtubeVideoId(null)).toBeNull();
  });
});

describe('videoScriptError', () => {
  it("shows the server's own message", () => {
    expect(videoScriptError({ status: 403, error: { message: "That video isn't on one of your connected YouTube channels." } }))
      .toBe("That video isn't on one of your connected YouTube channels.");
    expect(videoScriptError({ status: 400, error: { errors: [{ message: 'Choose 2D or 3D.' }] } })).toBe('Choose 2D or 3D.');
  });

  it('falls back to a plain sentence, never the raw error', () => {
    expect(videoScriptError({ status: 0 })).toContain('could not be reached');
    expect(videoScriptError({ status: 401 })).toContain('Sign in');
    expect(videoScriptError({ status: 500, error: '<html>stack trace</html>' })).toBe('The script could not be made from that video. Try again.');
    expect(videoScriptError(null)).toBe('The script could not be made from that video. Try again.');
  });

  it('caps a long message', () => {
    expect(videoScriptError({ error: { message: 'x'.repeat(1000) } }).length).toBe(300);
  });
});

describe('elapsedLabel', () => {
  it('reads as minutes and seconds', () => {
    expect(elapsedLabel(0)).toBe('0:00');
    expect(elapsedLabel(65.7)).toBe('1:05');
    expect(elapsedLabel(-3)).toBe('0:00');
  });
});
