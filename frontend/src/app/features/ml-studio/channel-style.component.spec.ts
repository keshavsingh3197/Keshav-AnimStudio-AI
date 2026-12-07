import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChannelStyleProfile } from '../../core/models/channel-style.models';
import { ChannelStyleService } from '../../core/services/channel-style.service';
import { StatusService } from '../../core/services/status.service';
import { StoryAgentService } from '../../core/services/story-agent.service';
import { ChannelStyleComponent } from './channel-style.component';

function profile(overrides: Partial<ChannelStyleProfile> = {}): ChannelStyleProfile {
  return {
    id: 'csp_1',
    channelId: 'UCabcdefghijklmnopqrstuv',
    channelTitle: 'Desi Toons',
    handle: 'desitoons',
    channelThumbnailUrl: null,
    subscribers: 1200,
    totalViews: 99000,
    totalVideos: 40,
    videos: [
      { videoId: 'aaaaaaaaaa1', title: 'Low', publishedAtUtc: null, durationSeconds: 45, views: 10, likes: 1, comments: 0, thumbnailUrl: null, tags: [] },
      { videoId: 'aaaaaaaaaa2', title: 'High', publishedAtUtc: null, durationSeconds: 45, views: 900, likes: 1, comments: 0, thumbnailUrl: null, tags: [] },
    ],
    metadata: {
      videosRead: 2, shortsShare: 1, medianLengthSeconds: 45, medianShortSeconds: 45, medianLongSeconds: 0, uploadsPerWeek: 1,
      medianViews: 455, bestDayOfWeek: 5, bestHourUtc: 14, averageTitleLength: 20, titlesWithEmoji: 0.5, titlesWithQuestion: 0.5,
      titlesWithExclamation: 0, titlesWithSeparator: 0, titlesInDevanagari: 0, titlesAllCapsWord: 0, topTitleWords: [], topTags: [],
      titlePatterns: [],
    },
    videoAnalysisPermitted: true,
    sampleVideoIds: ['aaaaaaaaaa1', 'aaaaaaaaaa2'],
    videoReads: [],
    style: {
      format: 'shorts', formatDetail: 'vertical 2D cartoon', typicalLengthSeconds: 45, hooks: ['slap sound'], cutsPerMinute: 26,
      pacing: 'fast', castTypes: ['strict father'], jokeStructures: [], twistPositionPercent: 85, settings: [], onScreenText: [],
      bannerStyles: [], music: [], soundEffects: [], thumbnailPatterns: [], titlePatterns: [], videosWatched: 0,
    },
    ideas: [],
    fetchedAtUtc: '2026-12-07T10:00:00Z',
    analysedAtUtc: null,
    lastError: null,
    updatedAtUtc: '2026-12-07T10:00:00Z',
    ...overrides,
  };
}

describe('ChannelStyleComponent', () => {
  const api = {
    list: vi.fn(),
    get: vi.fn(),
    study: vi.fn(),
    analyseNext: vi.fn(),
    resetReads: vi.fn(),
    ideas: vi.fn(),
    linkStory: vi.fn(),
    delete: vi.fn(),
  };
  const stories = { create: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    api.list.mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [ChannelStyleComponent],
      providers: [
        provideRouter([]),
        { provide: ChannelStyleService, useValue: api },
        { provide: StoryAgentService, useValue: stories },
        { provide: StatusService, useValue: { notify: vi.fn() } },
      ],
    });
  });

  it('studies a channel with the permission the person gave', () => {
    api.study.mockReturnValue(of(profile()));
    const fixture = TestBed.createComponent(ChannelStyleComponent);
    const c = fixture.componentInstance;
    c.channelInput = ' @desitoons ';
    c.permitted = true;
    c.study();
    expect(api.study).toHaveBeenCalledWith('@desitoons', true, false);
    expect(c.profile()?.channelTitle).toBe('Desi Toons');
    expect(c.topVideos()[0].title).toBe('High');
    expect(c.unread()).toBe(2);
  });

  it('watches the sampled videos one call at a time until all are read', async () => {
    const first = profile({ videoReads: [read('aaaaaaaaaa1')] });
    const second = profile({ videoReads: [read('aaaaaaaaaa1'), read('aaaaaaaaaa2')] });
    api.analyseNext.mockReturnValueOnce(of(first)).mockReturnValueOnce(of(second));
    const c = TestBed.createComponent(ChannelStyleComponent).componentInstance;
    c.profile.set(profile());
    await c.watchVideos();
    expect(api.analyseNext).toHaveBeenCalledTimes(2);
    expect(c.unread()).toBe(0);
    expect(c.watching()).toBe(false);
  });

  it('shows the server message when watching fails', async () => {
    api.analyseNext.mockReturnValue(throwError(() => new Error('The Gemini quota is used up for now.')));
    const c = TestBed.createComponent(ChannelStyleComponent).componentInstance;
    c.profile.set(profile());
    await c.watchVideos();
    expect(c.error()).toBe('The Gemini quota is used up for now.');
  });

  it('makes a 3D story from an idea in the channel pace and links it', async () => {
    const idea = {
      id: 'csi_1', title: 'Papa vs the fridge', premise: 'p', hook: null, beats: [], twist: null, cast: [], setting: null,
      onScreenText: null, thumbnailIdea: null, look: '3d' as const, format: 'Vertical' as const, targetSeconds: 45, score: 70,
      estimatedViews: 1000, tier: 'High', closeness: 0.1, storyNotes: 'notes', storyRunId: null, by: 'fake', createdAtUtc: '',
    };
    stories.create.mockReturnValue(of({ id: 'sr_1' }));
    api.linkStory.mockReturnValue(of(profile({ ideas: [{ ...idea, storyRunId: 'sr_1' }] })));
    const c = TestBed.createComponent(ChannelStyleComponent).componentInstance;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.profile.set(profile({ ideas: [idea] }));

    await c.makeVideo(idea);

    expect(stories.create).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Papa vs the fridge', genreId: 'funny', format: 'Vertical', targetSeconds: 45,
      options: expect.objectContaining({ artStyle: 'Cartoon3D', pace: 'Fast', lookStyle: 'Lively' }),
    }));
    expect(api.linkStory).toHaveBeenCalledWith('csp_1', 'csi_1', 'sr_1');
    expect(navigate).toHaveBeenCalledWith(['/story-agent', 'sr_1']);
  });
});

function read(videoId: string) {
  return {
    videoId, title: videoId, status: 'read' as const, error: null, format: null, lengthSeconds: null, hook: null,
    cutsPerMinute: 20, pacing: null, castTypes: [], jokeStructure: null, twistPositionPercent: 80, settings: [],
    onScreenText: null, bannerStyle: null, music: null, soundEffects: null, thumbnailPattern: null, titlePattern: null,
    model: 'm', readAtUtc: '',
  };
}
