import { MAX_LINK_LENGTH, MAX_LINK_VIDEO_BYTES, checkFetchedVideo, checkVideoLink } from './motion-copy-link';

describe('checkVideoLink', () => {
  it('accepts an https or http link and trims it', () => {
    expect(checkVideoLink('  https://youtu.be/abc123  ')).toEqual({ ok: true, url: 'https://youtu.be/abc123' });
    expect(checkVideoLink('http://www.example.com/v/1')).toEqual({ ok: true, url: 'http://www.example.com/v/1' });
  });

  it('asks for a link when there is none', () => {
    expect(checkVideoLink('')).toEqual({ ok: false, message: 'Paste a video link first.' });
    expect(checkVideoLink('   ')).toEqual({ ok: false, message: 'Paste a video link first.' });
    expect(checkVideoLink(null)).toEqual({ ok: false, message: 'Paste a video link first.' });
  });

  it('refuses text that is not a link', () => {
    expect(checkVideoLink('my dance video')).toEqual({ ok: false, message: 'That is not a link. It should start with https://' });
  });

  it('refuses other schemes, including script and file links', () => {
    for (const bad of ['javascript:alert(1)', 'file:///C:/video.mp4', 'ftp://example.com/v.mp4', 'data:video/mp4;base64,AAAA']) {
      expect(checkVideoLink(bad)).toEqual({ ok: false, message: 'Only http and https links can be fetched.' });
    }
  });

  it('refuses a link without a real website or one that is too long', () => {
    expect(checkVideoLink('https://localhost/video')).toEqual({ ok: false, message: 'That link has no website in it.' });
    expect(checkVideoLink(`https://youtu.be/${'a'.repeat(MAX_LINK_LENGTH)}`)).toEqual({ ok: false, message: 'That link is too long.' });
  });
});

describe('checkFetchedVideo', () => {
  it('accepts a video within the size limit', () => {
    expect(checkFetchedVideo({ fileSizeBytes: 20 * 1024 * 1024, isAudioOnly: false })).toBeNull();
    expect(checkFetchedVideo({ fileSizeBytes: MAX_LINK_VIDEO_BYTES, isAudioOnly: false })).toBeNull();
  });

  it('refuses a video over 500 MB and audio-only results', () => {
    expect(checkFetchedVideo({ fileSizeBytes: MAX_LINK_VIDEO_BYTES + 1, isAudioOnly: false })).toContain('500 MB');
    expect(checkFetchedVideo({ fileSizeBytes: 1000, isAudioOnly: true })).toContain('only had audio');
  });
});
