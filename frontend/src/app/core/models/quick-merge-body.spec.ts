import { NO_WATERMARK, quickMergeBody } from './api.models';

describe('quickMergeBody', () => {
  it('plays the clips back to back at High quality with no watermark or outro, levelled for YouTube', () => {
    const body = quickMergeBody(['a', 'b']);
    expect(body).toEqual({
      assetIds: ['a', 'b'],
      fit: 'Cover',
      backgroundColor: null,
      quality: 'High',
      transition: 'None',
      transitionSeconds: 0,
      muteClipAudio: false,
      backgroundMusicAssetId: null,
      backgroundMusicVolume: 0.25,
      musicTracks: [],
      watermark: NO_WATERMARK,
      includeOutro: false,
      youTubeLoudness: true,
    });
    expect(body.watermark.kind).toBe('None');
  });

  it("keeps the screen's own choices over the defaults", () => {
    const body = quickMergeBody(['a'], { fit: 'Contain', transition: 'Fade', transitionSeconds: 0.5, outputWidth: 1080, outputHeight: 1920 });
    expect(body.fit).toBe('Contain');
    expect(body.transition).toBe('Fade');
    expect(body.transitionSeconds).toBe(0.5);
    expect([body.outputWidth, body.outputHeight]).toEqual([1080, 1920]);
    expect(body.quality).toBe('High');
  });
});
