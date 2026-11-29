/** `Both` sends 16:9 and YouTube's dual format crops the vertical (Shorts feed) version from its centre. */
export type LiveStreamOrientation = 'Landscape' | 'Portrait' | 'Both';
export type LiveStreamQuality = 'Hd720' | 'Hd1080';
export type LiveStreamItemKind = 'Video' | 'CoverAndAudio';
export type LiveStreamItemSource = 'Upload' | 'Render' | 'Asset' | 'Url' | 'ReleaseKit';
export type LiveStreamItemState = 'Waiting' | 'Fetching' | 'Preparing' | 'Ready' | 'Failed';
export type LiveStreamState =
  | 'Preparing' | 'Ready' | 'Connecting' | 'Live' | 'Reconnecting' | 'Ended' | 'Stopped' | 'Failed';
export type LiveStreamKeyState = 'Missing' | 'Saved' | 'Rejected' | 'Unreadable';

export interface LiveStreamSettings {
  /** An id from the server's own destination list; the server never takes a URL. */
  destination: string;
  orientation: LiveStreamOrientation;
  quality: LiveStreamQuality;
  /** Total plays of the whole playlist; 0 means until stopped. */
  loops: number;
  shuffle: boolean;
  /** A new random order every pass (implies shuffle). */
  reshuffleEachLoop?: boolean;
  /** Items each pass plays; 0 or missing means all. */
  itemsPerLoop?: number;
  /** Minutes on air before the stream ends by itself; 0 or missing means no limit of its own. */
  stopAfterMinutes?: number;
  autoReconnect: boolean;
  label?: string;
  rightsConfirmed: boolean;
}

/** One playlist entry as sent to the server. File fields name multipart parts, never paths. */
export interface LiveStreamItemRequest {
  source: LiveStreamItemSource;
  title?: string;
  fileField?: string;
  coverField?: string;
  renderJobId?: string;
  assetId?: string;
  coverAssetId?: string;
  url?: string;
  audioOnly?: boolean;
  releaseKitId?: string;
  useVisualizer?: boolean;
}

/** A playlist entry in the browser, before it is sent: files are still File objects. */
export interface PlaylistEntry {
  /** Stable id for the list's track-by and reordering. */
  key: string;
  source: LiveStreamItemSource;
  title: string;
  /** What the row shows under the title. */
  detail: string;
  file?: File;
  cover?: File;
  renderJobId?: string;
  assetId?: string;
  coverAssetId?: string;
  url?: string;
  audioOnly?: boolean;
  releaseKitId?: string;
  useVisualizer?: boolean;
  /** "Video", "Song", "Clip Studio export", ... */
  typeLabel: string;
  /** Known up front where the source says so; measured in the browser for uploads and on preview. */
  durationSeconds?: number;
  width?: number;
  height?: number;
  thumbnailUrl?: string;
}

/**
 * Where the key comes from: a channel's saved key, one pasted for this stream, or a broadcast
 * created on a connected YouTube channel (its key is looked up on the server). Exactly one.
 */
export interface LiveStreamGoLive {
  channelId?: string;
  streamKey?: string;
  youTube?: { channelId: string; broadcastId: string };
}

export interface LiveStreamDestination {
  id: string;
  name: string;
  keyHelpUrl?: string | null;
}

export interface LiveStreamKeyStatus {
  channelId: string;
  destinationId: string;
  state: LiveStreamKeyState;
  masked: string;
  fingerprint?: string | null;
  createdAt?: string | null;
  rotatedAt?: string | null;
  lastUsedAt?: string | null;
  rejectedAt?: string | null;
}

export interface LiveStreamChannel {
  id: string;
  name: string;
  isDefault: boolean;
  keys: LiveStreamKeyStatus[];
}

export interface LiveStreamSetup {
  destinations: LiveStreamDestination[];
  channels: LiveStreamChannel[];
  canUseSavedKeys: boolean;
  canManageKeys: boolean;
  allowLinks: boolean;
  maxItems: number;
  maxStreamsPerUser: number;
  cameraEnabled: boolean;
  cameraMaxChunkBytes: number;
  /** A YouTube Data API key is set on the server, so subscriber and viewer counts can be shown. */
  audienceStatsEnabled: boolean;
}

export interface LiveStreamItemStatus {
  index: number;
  title: string;
  source: LiveStreamItemSource;
  kind: LiveStreamItemKind;
  state: LiveStreamItemState;
  progress: number;
  durationSeconds: number;
  message?: string | null;
}

export interface LiveStreamStatus {
  id: string;
  label: string;
  destinationId: string;
  destinationName: string;
  orientation: LiveStreamOrientation;
  quality: LiveStreamQuality;
  loops: number;
  shuffle: boolean;
  autoReconnect: boolean;
  state: LiveStreamState;
  canGoLive: boolean;
  channelId?: string | null;
  createdAt: string;
  liveSince?: string | null;
  endedAt?: string | null;
  playlistDurationSeconds: number;
  streamedSeconds: number;
  currentItem?: number | null;
  reconnects: number;
  speed?: number | null;
  message?: string | null;
  keyNeedsAttention: boolean;
  items: LiveStreamItemStatus[];
  reshuffleEachLoop?: boolean;
  itemsPerLoop?: number;
  stopAfterMinutes?: number;
  /** When this run ends by itself: the stop-after time or the server's limit. */
  stopsAt?: string | null;
  /** The next few items, by index, after the one on air. */
  upNext?: number[] | null;
}

/** Sets a composed picture as a broadcast's custom thumbnail. */
export interface LiveStreamThumbnailRequest {
  channelId: string;
  broadcastId: string;
  /** A data URL or plain base64 JPEG/PNG; re-encoded on the server. */
  imageBase64: string;
}

// ------------------------------------------------------------------ presets

/** Where a preset's key comes from: a channel's saved key, a key pasted each time, or a new YouTube broadcast. */
export type LiveStreamKeyMode = 'channel' | 'paste' | 'youtube';

/** How a preset's streams are sent; as `LiveStreamSettings` without the per-stream rights confirmation. */
export interface LiveStreamPresetSettings {
  destination: string;
  quality: LiveStreamQuality;
  orientation: LiveStreamOrientation;
  loops: number;
  shuffle: boolean;
  /** A new random order every pass (implies shuffle). */
  reshuffleEachLoop?: boolean;
  /** Items each pass plays; 0 or missing means all. */
  itemsPerLoop?: number;
  /** Minutes on air before the stream ends by itself; 0 or missing means no limit of its own. */
  stopAfterMinutes?: number;
  autoReconnect: boolean;
  label?: string | null;
}

/** A playlist entry by reference. Uploaded files can't be kept, so `source` is never 'Upload'. */
export interface LiveStreamPresetItem {
  source: LiveStreamItemSource;
  title: string;
  typeLabel?: string | null;
  detail?: string | null;
  renderJobId?: string | null;
  assetId?: string | null;
  coverAssetId?: string | null;
  url?: string | null;
  audioOnly?: boolean;
  releaseKitId?: string | null;
  useVisualizer?: boolean;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  thumbnailUrl?: string | null;
}

/** What a new YouTube broadcast is created with each time the preset is played. */
export interface LiveStreamPresetYouTube {
  channelId: string;
  topic?: string | null;
  brief?: string | null;
  tone?: string | null;
  language?: string | null;
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacy: 'public' | 'unlisted' | 'private';
  madeForKids: boolean;
  enableDvr: boolean;
}

export interface LiveStreamPresetRequest {
  name: string;
  settings: LiveStreamPresetSettings;
  items: LiveStreamPresetItem[];
  keyMode: LiveStreamKeyMode;
  channelId?: string | null;
  youTube?: LiveStreamPresetYouTube | null;
}

export interface LiveStreamPreset extends LiveStreamPresetRequest {
  id: string;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string | null;
  uses: number;
}

/** A saved record of one past or current Go Live stream. */
export interface LiveStreamHistoryEntry {
  id: string;
  name: string;
  destinationId: string;
  destinationName: string;
  quality: string;
  orientation: string;
  loops: number;
  shuffle: boolean;
  channelId?: string | null;
  itemTitles: string[];
  state: string;
  message?: string | null;
  streamedSeconds: number;
  reconnects: number;
  createdAtUtc: string;
  updatedAtUtc: string;
  liveSinceUtc?: string | null;
  endedAtUtc?: string | null;
}

/** States in which a stream holds a worker on the server. */
export const BUSY_STATES: readonly LiveStreamState[] = ['Preparing', 'Connecting', 'Live', 'Reconnecting'];

/** States in which media is going out. */
export const SENDING_STATES: readonly LiveStreamState[] = ['Connecting', 'Live', 'Reconnecting'];

// ------------------------------------------------------------------ camera / screen streams

export type CameraContainer = 'WebM' | 'Mp4';
export type CameraStreamState = 'Connecting' | 'Live' | 'Reconnecting' | 'Ended' | 'Stopped' | 'Failed';

export interface CameraStreamSettings {
  destination: string;
  orientation: LiveStreamOrientation;
  quality: LiveStreamQuality;
  container: CameraContainer;
  autoReconnect: boolean;
  label?: string;
  /** Everyone on camera agreed to be broadcast, and the presenter holds the rights to what is shown. */
  rightsConfirmed: boolean;
}

export interface CameraStreamStatus {
  id: string;
  label: string;
  destinationId: string;
  destinationName: string;
  orientation: LiveStreamOrientation;
  quality: LiveStreamQuality;
  container: CameraContainer;
  state: CameraStreamState;
  channelId?: string | null;
  createdAt: string;
  liveSince?: string | null;
  endedAt?: string | null;
  /** Which recording the server expects; it changes when the encoder restarts. */
  generation: number;
  nextSequence: number;
  receivedBytes: number;
  streamedSeconds: number;
  speed?: number | null;
  reconnects: number;
  message?: string | null;
  keyNeedsAttention: boolean;
}

export interface YouTubeChannelStats {
  channelId: string;
  title: string;
  subscriberCount?: number | null;
  subscribersHidden: boolean;
  viewCount?: number | null;
  videoCount?: number | null;
}

export interface YouTubeLiveStats {
  videoId: string;
  title: string;
  isLive: boolean;
  concurrentViewers?: number | null;
  likeCount?: number | null;
  viewCount?: number | null;
}

export interface YouTubeAudienceStats {
  channel?: YouTubeChannelStats | null;
  live?: YouTubeLiveStats | null;
  fetchedAt: string;
}

export const CAMERA_ACTIVE_STATES: readonly CameraStreamState[] = ['Connecting', 'Live', 'Reconnecting'];
