import { AutomationPost, AutomationYouTubeRemoval } from '../../core/services/automation.service';
import {
  characterName, checkPictureFile, cleanBannerLabel, cleanRashifalCopy, dedupeWebsitesByName,
  formatDisplay, fromLocalDateTimeInput, humanizeCodeLabel, isAwaitingReview, isAwaitingScript, isFutureUtc,
  isSingleStoragePicker, maxSecondsFor, pct, postReadiness, privacyDisplay, readErr, removalActionLabel, replacePostInList,
  reviewTarget, toLocalDateTimeInput, youtubeCommunityUrl, youtubeTagsLength,
} from './automation-hub.helpers';
import { FULL_VIDEO_MAX_SECONDS, REVIEW_SUMMARY_PREFIX, SHORT_MAX_SECONDS } from './automation-hub.options';

/** Only the fields a test sets; the helpers read nothing else. */
const post = (fields: Partial<AutomationPost>): AutomationPost => ({ tags: [], ...fields }) as AutomationPost;

describe('story waiting states', () => {
  const waiting = { status: 'GeneratingVideo', attachedStoryRunId: 'run1' } as const;

  it('spots a story paused for review and says what to review', () => {
    const p = post({ ...waiting, storyStageSummary: `${REVIEW_SUMMARY_PREFIX}the voices` });
    expect(isAwaitingReview(p)).toBe(true);
    expect(reviewTarget(p)).toBe('the voices');
  });

  it('is not awaiting review without a story run, or once the video is done', () => {
    const summary = `${REVIEW_SUMMARY_PREFIX}the music`;
    expect(isAwaitingReview(post({ status: 'GeneratingVideo', storyStageSummary: summary }))).toBe(false);
    expect(isAwaitingReview(post({ ...waiting, status: 'VideoReadyForReview', storyStageSummary: summary }))).toBe(false);
  });

  it('spots a story waiting for a pasted script', () => {
    expect(isAwaitingScript(post({ ...waiting, storyStageSummary: 'Waiting for your pasted script' }))).toBe(true);
    expect(isAwaitingScript(post({ ...waiting, storyStageSummary: 'Rendering scenes' }))).toBe(false);
  });
});

describe('maxSecondsFor', () => {
  it('lets a wide video run long and keeps everything else short', () => {
    expect(maxSecondsFor('Wide')).toBe(FULL_VIDEO_MAX_SECONDS);
    expect(maxSecondsFor('Vertical')).toBe(SHORT_MAX_SECONDS);
    expect(maxSecondsFor(null)).toBe(SHORT_MAX_SECONDS);
  });
});

describe('youtubeTagsLength', () => {
  it('counts tags the way YouTube does: quotes around spaced tags, commas between, blanks skipped', () => {
    // "a b" is 3 + 2 quotes, "c" is 1, one comma between them.
    expect(youtubeTagsLength(['a b', ' c ', '  ', ''])).toBe(7);
    expect(youtubeTagsLength([])).toBe(0);
  });
});

describe('local date-time inputs', () => {
  it('round-trips a UTC instant through the datetime-local value', () => {
    const utc = new Date(2026, 4, 6, 7, 8).toISOString();
    const local = toLocalDateTimeInput(utc);
    expect(local).toBe('2026-05-06T07:08');
    expect(fromLocalDateTimeInput(local)).toBe(utc);
  });

  it('gives empty values for missing or unreadable input', () => {
    expect(toLocalDateTimeInput(null)).toBe('');
    expect(toLocalDateTimeInput('not a date')).toBe('');
    expect(fromLocalDateTimeInput('   ')).toBeNull();
    expect(fromLocalDateTimeInput('nonsense')).toBeNull();
  });
});

describe('isFutureUtc and privacyDisplay', () => {
  const future = new Date(Date.now() + 86_400_000).toISOString();
  const past = new Date(Date.now() - 86_400_000).toISOString();

  it('only calls a readable, later instant the future', () => {
    expect(isFutureUtc(future)).toBe(true);
    expect(isFutureUtc(past)).toBe(false);
    expect(isFutureUtc('garbage')).toBe(false);
    expect(isFutureUtc(undefined)).toBe(false);
  });

  it('shows a published post with a future release as private until then', () => {
    expect(privacyDisplay(post({ status: 'Published', scheduledAtUtc: future, privacy: 'Public' }))).toContain('Releases at Scheduled Time');
    expect(privacyDisplay(post({ status: 'Published', scheduledAtUtc: past, privacy: 'Public' }))).toBe('👁 Public');
  });

  it('labels the privacy setting, defaulting to public', () => {
    expect(privacyDisplay(post({ privacy: 'PRIVATE' }))).toBe('🔒 Private');
    expect(privacyDisplay(post({ privacy: 'unlisted' }))).toBe('🔗 Unlisted');
    expect(privacyDisplay(post({}))).toBe('👁 Public');
  });
});

describe('formatDisplay', () => {
  it('names the known formats and passes others through', () => {
    expect(formatDisplay('Wide')).toBe('📺 Video (16:9)');
    expect(formatDisplay('Vertical')).toBe('📱 Short (9:16)');
    expect(formatDisplay('CommunityPost')).toBe('🖼 Community (1:1)');
    expect(formatDisplay('Square')).toBe('Square');
    expect(formatDisplay(null)).toBe('Video');
  });
});

describe('checkPictureFile', () => {
  const file = (name: string, type: string, size = 10) => {
    const f = new File(['x'], name, { type });
    Object.defineProperty(f, 'size', { value: size });
    return f;
  };

  it('accepts PNG, JPG and WebP by type or by extension', () => {
    expect(checkPictureFile(file('a.png', 'image/png'))).toBeNull();
    expect(checkPictureFile(file('a.JPEG', ''))).toBeNull();
    expect(checkPictureFile(file('a.webp', 'application/octet-stream'))).toBeNull();
  });

  it('refuses other files and pictures over 25 MB, naming the file', () => {
    expect(checkPictureFile(file('notes.txt', 'text/plain'))).toBe('notes.txt: pick a PNG, JPG or WebP picture.');
    expect(checkPictureFile(file('big.png', 'image/png', 25 * 1024 * 1024 + 1))).toBe('big.png is larger than 25 MB.');
  });
});

describe('readErr', () => {
  it('uses an error message when there is one, else the fallback', () => {
    expect(readErr(new Error('boom'), 'fallback')).toBe('boom');
    expect(readErr({ message: 'from api' }, 'fallback')).toBe('from api');
    expect(readErr({ message: 42 }, 'fallback')).toBe('fallback');
    expect(readErr(new Error(''), 'fallback')).toBe('fallback');
    expect(readErr(null, 'fallback')).toBe('fallback');
  });
});

describe('removalActionLabel', () => {
  const form = (f: Partial<AutomationYouTubeRemoval>) => f as AutomationYouTubeRemoval;

  it('describes each removal choice', () => {
    expect(removalActionLabel(form({ deleteOnYouTube: true, republishNow: false }))).toBe('Delete on YouTube');
    expect(removalActionLabel(form({ deleteOnYouTube: false, republishNow: false, targetChannelId: 'UC1' }))).toBe('Mark as removed & move card');
    expect(removalActionLabel(form({ deleteOnYouTube: true, republishNow: true }))).toBe('Delete on YouTube & publish again');
    expect(removalActionLabel(form({ deleteOnYouTube: false, republishNow: true, targetChannelId: 'UC1' })))
      .toBe('Mark as removed & publish to new channel');
  });
});

describe('youtubeCommunityUrl', () => {
  it('links the channel community tab for a channel id, else YouTube Studio', () => {
    expect(youtubeCommunityUrl(post({ targetChannelId: 'UCabc' }))).toBe('https://www.youtube.com/channel/UCabc/community');
    expect(youtubeCommunityUrl(post({ targetChannelId: '@handle' }))).toBe('https://studio.youtube.com/');
    expect(youtubeCommunityUrl(post({}))).toBe('https://studio.youtube.com/');
  });
});

describe('small labels', () => {
  it('rounds a fraction to a percentage', () => {
    expect(pct(0.256)).toBe('26%');
  });

  it('falls back to Character A/B when a speaker has no name', () => {
    expect(characterName(post({ speakerAName: '  Ravi ' }), 'left')).toBe('Ravi');
    expect(characterName(post({ speakerBName: '   ' }), 'right')).toBe('Character B');
  });

  it('treats only the thumbnail and settings pickers as single-image pickers', () => {
    expect(isSingleStoragePicker({ kind: 'thumbnail', post: post({}) })).toBe(true);
    expect(isSingleStoragePicker({ kind: 'settings-bg' })).toBe(true);
    expect(isSingleStoragePicker({ kind: 'post', post: post({}) })).toBe(false);
    expect(isSingleStoragePicker(null)).toBe(false);
  });
});

describe('postReadiness', () => {
  const ready = post({
    title: 'A good title',
    description: 'A description that is comfortably longer than thirty characters.',
    tags: ['one', 'two', 'three'],
    categoryId: '22',
    targetChannelId: 'UCabc',
    targetChannelTitle: 'My channel',
    scheduledAtUtc: '2026-05-06T07:08:00Z',
    attachedRenderJobId: 'job1',
  });

  it('is all ready when every detail is set', () => {
    const r = postReadiness(ready, 'People & Blogs', true);
    expect(r.readyCount).toBe(10);
    expect(r.missingCount).toBe(0);
    expect(r.summary).toBe('All details ready');
    expect(r.items.find((i) => i.label === 'Category')?.hint).toBe('People & Blogs');
  });

  it('lists what is missing, in checklist order', () => {
    const r = postReadiness(post({ ...ready, title: 'x'.repeat(101), tags: ['one'] }), 'People & Blogs', false);
    expect(r.totalCount).toBe(10);
    expect(r.missingCount).toBe(3);
    expect(r.summary).toBe('Missing: Title, Tags, Thumbnail');
  });

  it('flags more than 15 hashtags and spam bait', () => {
    const tags = Array.from({ length: 16 }, (_, i) => `#t${i}`).join(' ');
    const r = postReadiness(post({ ...ready, title: 'Sub4sub today', description: `${ready.description} ${tags}` }), 'x', true);
    expect(r.summary).toBe('Missing: Hashtags, No spam bait');
    expect(postReadiness(post({ ...ready, description: `${ready.description} #a #b` }), 'x', true).missingCount).toBe(0);
  });

  it('counts an attached handoff as a video', () => {
    const r = postReadiness(post({ ...ready, attachedRenderJobId: undefined, attachedHandoffId: 'h1' }), 'x', true);
    expect(r.items.find((i) => i.label === 'Video')?.ok).toBe(true);
  });
});

describe('replacePostInList', () => {
  it('returns null when no all-dates snapshot is loaded', () => {
    expect(replacePostInList(null, post({ id: 'p1', title: 'Updated' }))).toBeNull();
  });

  it('replaces the matching post without mutating unrelated items', () => {
    const a = post({ id: 'a', title: 'Old A' });
    const b = post({ id: 'b', title: 'Keep B' });
    const next = replacePostInList([a, b], post({ id: 'a', title: 'New A', status: 'VideoReadyForReview' }));
    expect(next?.map((x) => `${x.id}:${x.title}:${x.status ?? ''}`)).toEqual([
      'a:New A:VideoReadyForReview',
      'b:Keep B:',
    ]);
  });
});

describe('UI copy & deduplication helpers', () => {
  it('strips redundant trailing dates from banners', () => {
    expect(cleanBannerLabel('YOUTUBE CREATOR WORKFLOW • 2026-12-09', '2026-12-09')).toBe('YOUTUBE CREATOR WORKFLOW');
    expect(cleanBannerLabel("TODAY'S HINDU PANCHANG", '2026-12-09')).toBe("TODAY'S HINDU PANCHANG");
  });

  it('humanizes PascalCase category and mode labels', () => {
    expect(humanizeCodeLabel('AajKaItihaas')).toBe('Aaj Ka Itihaas');
    expect(humanizeCodeLabel('PreviewOnly')).toBe('Preview Only');
    expect(humanizeCodeLabel('CustomValue')).toBe('Custom Value');
  });

  it('removes duplicate Hindi prefixes and nested None parentheses in Rashifal text', () => {
    expect(cleanRashifalCopy('आचरण एवं उपाय: प्रातः सूर्य को अर्घ्य दें।', 'आचरण एवं उपाय')).toBe('प्रातः सूर्य को अर्घ्य दें।');
    expect(cleanRashifalCopy('Plan near Abhijit Muhurat (None (Avoided on Wednesday)).')).toBe('Plan near Abhijit Muhurat (Avoided on Wednesday).');
  });

  it('deduplicates ecosystem website entries with identical labels', () => {
    const deduped = dedupeWebsitesByName([
      { key: 'ghar-ledger', name: 'Ghar Ledger', shortLabel: 'Ghar Ledger' },
      { key: 'ghar', name: 'Ghar Ledger', shortLabel: 'Ghar Ledger' },
      { key: 'panchang', name: 'Panchang', shortLabel: 'Panchang' },
    ]);
    expect(deduped.map((s) => s.key)).toEqual(['ghar-ledger', 'panchang']);
  });
});
