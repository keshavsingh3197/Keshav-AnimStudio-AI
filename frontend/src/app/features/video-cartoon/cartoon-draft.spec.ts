import { loadDraft, savedAgo, videoTag } from './cartoon-draft';

describe('cartoon draft', () => {
  it('says how long ago a draft was saved', () => {
    const now = 1_000_000_000;
    expect(savedAgo(now - 10_000, now)).toBe('just now');
    expect(savedAgo(now - 60_000, now)).toBe('1 minute ago');
    expect(savedAgo(now - 5 * 60_000, now)).toBe('5 minutes ago');
    expect(savedAgo(now - 2 * 3_600_000, now)).toBe('2 hours ago');
    expect(savedAgo(now - 3 * 86_400_000, now)).toBe('3 days ago');
  });

  it('tags a video by its name, size and change time, so a new file is copied again', () => {
    const a = { name: 'a.mp4', size: 10, lastModified: 5 } as unknown as Blob;
    const b = { name: 'a.mp4', size: 11, lastModified: 5 } as unknown as Blob;
    expect(videoTag(a)).not.toBe(videoTag(b));
    expect(videoTag(a)).toBe(videoTag({ ...a } as unknown as Blob));
  });

  it('fails soft when the browser has no storage for drafts', async () => {
    await expect(loadDraft()).resolves.toBeNull();
  });
});
