/** Channel style (ML Studio): how a studied YouTube channel's videos work, and ideas made in that style. */

export interface ChannelStyleVideo {
  videoId: string;
  title: string;
  publishedAtUtc: string | null;
  durationSeconds: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  thumbnailUrl: string | null;
  tags: string[];
}

export interface ChannelMetadataPatterns {
  videosRead: number;
  shortsShare: number;
  medianLengthSeconds: number;
  medianShortSeconds: number;
  medianLongSeconds: number;
  uploadsPerWeek: number;
  medianViews: number;
  bestDayOfWeek: number | null;
  bestHourUtc: number | null;
  averageTitleLength: number;
  titlesWithEmoji: number;
  titlesWithQuestion: number;
  titlesWithExclamation: number;
  titlesWithSeparator: number;
  titlesInDevanagari: number;
  titlesAllCapsWord: number;
  topTitleWords: string[];
  topTags: string[];
  titlePatterns: string[];
}

export interface ChannelVideoStyleRead {
  videoId: string;
  title: string;
  status: 'read' | 'failed';
  error: string | null;
  format: string | null;
  lengthSeconds: number | null;
  hook: string | null;
  cutsPerMinute: number | null;
  pacing: string | null;
  castTypes: string[];
  jokeStructure: string | null;
  twistPositionPercent: number | null;
  settings: string[];
  onScreenText: string | null;
  bannerStyle: string | null;
  music: string | null;
  soundEffects: string | null;
  thumbnailPattern: string | null;
  titlePattern: string | null;
  model: string | null;
  readAtUtc: string;
}

export interface ChannelStyleSummary {
  format: 'shorts' | 'long' | 'mixed';
  formatDetail: string | null;
  typicalLengthSeconds: number;
  hooks: string[];
  cutsPerMinute: number | null;
  pacing: string | null;
  castTypes: string[];
  jokeStructures: string[];
  twistPositionPercent: number | null;
  settings: string[];
  onScreenText: string[];
  bannerStyles: string[];
  music: string[];
  soundEffects: string[];
  thumbnailPatterns: string[];
  titlePatterns: string[];
  videosWatched: number;
}

export type ChannelStyleLook = '2d' | '3d';
export type ChannelStyleFormat = 'Vertical' | 'Wide';

export interface ChannelStyleIdea {
  id: string;
  title: string;
  premise: string;
  hook: string | null;
  beats: string[];
  twist: string | null;
  cast: string[];
  setting: string | null;
  onScreenText: string | null;
  thumbnailIdea: string | null;
  look: ChannelStyleLook;
  format: ChannelStyleFormat;
  targetSeconds: number;
  score: number;
  estimatedViews: number;
  tier: string | null;
  closeness: number;
  storyNotes: string;
  storyRunId: string | null;
  by: string | null;
  createdAtUtc: string;
}

export interface ChannelStyleProfile {
  id: string;
  channelId: string;
  channelTitle: string;
  handle: string | null;
  channelThumbnailUrl: string | null;
  subscribers: number | null;
  totalViews: number | null;
  totalVideos: number | null;
  videos: ChannelStyleVideo[];
  metadata: ChannelMetadataPatterns;
  videoAnalysisPermitted: boolean;
  sampleVideoIds: string[];
  videoReads: ChannelVideoStyleRead[];
  style: ChannelStyleSummary;
  ideas: ChannelStyleIdea[];
  fetchedAtUtc: string;
  analysedAtUtc: string | null;
  lastError: string | null;
  updatedAtUtc: string;
}

export interface ChannelStyleListItem {
  id: string;
  channelId: string;
  channelTitle: string;
  handle: string | null;
  channelThumbnailUrl: string | null;
  subscribers: number | null;
  format: string;
  videosRead: number;
  videosWatched: number;
  ideaCount: number;
  updatedAtUtc: string;
}

export interface ChannelStyleIdeasBody {
  count: number;
  look: ChannelStyleLook;
  format?: ChannelStyleFormat | null;
  castNote?: string | null;
  notes?: string | null;
}
