import {
  aspectRatioLabel,
  editNameTaken,
  formatBytes,
  nextEditName,
  videoFormat,
  videoFormatTag,
} from './api.models';

describe('video shape', () => {
  it('names the shape from the canvas', () => {
    expect(videoFormat(1080, 1920)).toBe('Short');
    expect(videoFormat(1080, 1080)).toBe('Square');
    expect(videoFormat(1920, 1080)).toBe('Video');
  });

  it('reduces the ratio, and falls back to a decimal when it would not read', () => {
    expect(aspectRatioLabel(1920, 1080)).toBe('16:9');
    expect(aspectRatioLabel(1080, 1350)).toBe('4:5');
    expect(aspectRatioLabel(1001, 500)).toBe('2.00:1');
    expect(aspectRatioLabel(0, 1080)).toBe('');
  });

  it('tags a listing with both', () => {
    expect(videoFormatTag(1080, 1920)).toBe('Short · 9:16');
  });
});

describe('formatBytes', () => {
  it('uses binary units with one decimal under a hundred', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(820 * 1024 * 1024)).toBe('820 MB');
    expect(formatBytes(1.4 * 1024 ** 3)).toBe('1.4 GB');
  });

  it('shows a dash for nothing to show', () => {
    expect(formatBytes(null)).toBe('—');
    expect(formatBytes(undefined)).toBe('—');
    expect(formatBytes(Number.NaN)).toBe('—');
  });
});

describe('edit names', () => {
  const taken = [{ name: 'Short 2' }, { name: 'short 5 - festival cut' }, { name: 'Video 1' }, { name: 'Shorts recap' }];

  it('numbers one past the highest of that kind, so a deleted number never returns', () => {
    expect(nextEditName('Short', taken)).toBe('Short 6');
    expect(nextEditName('Video', taken)).toBe('Video 2');
    expect(nextEditName('Square', taken)).toBe('Square 1');
  });

  it('spots a name already used by another edit, ignoring case and spaces', () => {
    const edits = [{ id: 'a', name: 'Short 2' }, { id: 'b', name: 'Festival' }];

    expect(editNameTaken('  festival ', edits)).toBe(true);
    expect(editNameTaken('Festival', edits, 'b')).toBe(false);
    expect(editNameTaken('   ', edits)).toBe(false);
  });
});
