import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { silentHttpContext } from '../interceptors/loading.interceptor';
import { ApiResponse } from '../models/api.models';
import { YouTubeChannel } from '../models/youtube.models';
import { MediaTicketService } from './media-ticket.service';

export type RemakeDeliverySourceMode = 'YouTubeUrl' | 'CustomContent' | 'UrlAndNotes';
export type RemakeDeliveryPublishMode = 'ReviewFirst' | 'SchedulePeakSeo' | 'PublishNow';
export type RemakeDeliveryStatus =
  | 'Queued'
  | 'ExtractingSource'
  | 'PlanningScript'
  | 'GeneratingVisuals'
  | 'SynthesizingAudio'
  | 'RenderingFullVideo'
  | 'RenderingShort'
  | 'ReadyForReview'
  | 'UploadingToYouTube'
  | 'Scheduled'
  | 'Published'
  | 'Failed'
  | 'Cancelled';

export type RemakeMediaKind = 'thumbnail' | 'community' | 'backdrop' | 'full' | 'short';

export interface RemakeCalloutItem {
  badge: string;
  text: string;
  tone: string;
}

export interface RemakeDeliveryScene {
  id: string;
  number: number;
  actLabel: string;
  breadcrumb: string;
  chapterTitle: string;
  title: string;
  subtitle: string;
  theme: string;
  visualKind: string;
  panelTitle: string;
  points: string[];
  leftItems: string[];
  rightItems: string[];
  callouts: RemakeCalloutItem[];
  narration: string;
  speechStartSeconds: number;
  speechDurationSeconds: number;
  sceneStartSeconds: number;
  sceneEndSeconds: number;
}

export interface RemakeShortBeat {
  id: string;
  badge: string;
  headline: string;
  subline: string;
  accentHex: string;
  pathLabel: string;
  wrongLabel: string;
  wrongValue: string;
  rightLabel: string;
  rightValue: string;
  narration: string;
  speechStartSeconds: number;
  speechDurationSeconds: number;
  sceneStartSeconds: number;
  sceneEndSeconds: number;
}

export interface RemakeMythItem {
  number: number;
  claim: string;
  verdict: string;
}

export interface RemakeThumbnailCopy {
  topHeadline: string;
  highlightBadge: string;
  leftMetric: string;
  leftSubline: string;
  rightMetric: string;
  rightSubline: string;
  footerTag: string;
}

export interface RemakeCommunityPack {
  postText: string;
  pollOptions: string[];
  cardHeadline: string;
  cardSubheadline: string;
  cardScorePrompt: string;
  cardHighlights: string[];
}

export interface RemakeDeliveryJob {
  id: string;
  userId: string;
  targetChannelId: string;
  targetChannelTitle: string;
  targetChannelHandle: string;

  sourceMode: RemakeDeliverySourceMode;
  sourceYouTubeUrl: string;
  sourceVideoId: string;
  sourceTitle: string;
  sourceAuthor: string;
  sourceTranscriptExcerpt: string;
  customContentPrompt: string;
  styleNotes: string;
  brandLabel: string;

  language: string;
  voiceId: string;
  categoryId: string;
  bgmPresetId: string;
  generateFullVideo: boolean;
  generateShort: boolean;
  generateThumbnail: boolean;
  generateCommunityPack: boolean;
  publishMode: RemakeDeliveryPublishMode;
  fullScheduledAtUtc?: string | null;
  shortScheduledAtUtc?: string | null;
  customBackdropPath?: string | null;

  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  chapters: string[];
  pinnedComment: string;

  shortTitle: string;
  shortDescription: string;
  shortTags: string[];

  thumbnailCopy: RemakeThumbnailCopy;
  fullScenes: RemakeDeliveryScene[];
  shortBeats: RemakeShortBeat[];
  fakeMyths: RemakeMythItem[];
  communityPack: RemakeCommunityPack;

  heroBackdropPath?: string | null;
  thumbnailPath?: string | null;
  communityCardPath?: string | null;
  fullVideoPath?: string | null;
  fullDurationSeconds?: number | null;
  fullSizeBytes?: number | null;
  shortVideoPath?: string | null;
  shortDurationSeconds?: number | null;
  shortSizeBytes?: number | null;

  fullUploadId?: string | null;
  fullYouTubeVideoId?: string | null;
  fullYouTubeUrl?: string | null;
  fullYouTubeStudioUrl?: string | null;

  shortUploadId?: string | null;
  shortYouTubeVideoId?: string | null;
  shortYouTubeUrl?: string | null;
  shortYouTubeStudioUrl?: string | null;

  status: RemakeDeliveryStatus;
  currentStepLabel: string;
  progressPercent: number;
  errorMessage?: string | null;
  logs: string[];
  createdAtUtc: string;
  updatedAtUtc: string;
  completedAtUtc?: string | null;
  isTerminal?: boolean;
}

export interface RemakeAgentConfig {
  channels: YouTubeChannel[];
  suggestedFullScheduleUtc: string;
  suggestedShortScheduleUtc: string;
  nodeAvailable: boolean;
  browserAvailable: boolean;
  voices: string[];
  bgmPresets: string[];
}

export interface CreateRemakeJobRequest {
  sourceYouTubeUrl?: string | null;
  customContentPrompt?: string | null;
  styleNotes?: string | null;
  targetChannelId: string;
  language?: string;
  voiceId?: string;
  categoryId?: string;
  bgmPresetId?: string;
  brandLabel?: string | null;
  generateFullVideo?: boolean;
  generateShort?: boolean;
  generateThumbnail?: boolean;
  generateCommunityPack?: boolean;
  publishMode?: RemakeDeliveryPublishMode;
  fullScheduledAtUtc?: string | null;
  shortScheduledAtUtc?: string | null;
}

export interface UpdateRemakeDraftRequest {
  title?: string | null;
  description?: string | null;
  tags?: string[] | null;
  pinnedComment?: string | null;
  shortTitle?: string | null;
  shortDescription?: string | null;
  shortTags?: string[] | null;
  communityPostText?: string | null;
  communityPollOptions?: string[] | null;
  targetChannelId?: string | null;
  publishMode?: RemakeDeliveryPublishMode | null;
  fullScheduledAtUtc?: string | null;
  shortScheduledAtUtc?: string | null;
}

export interface PublishRemakeJobRequest {
  publishMode?: RemakeDeliveryPublishMode | null;
  fullScheduledAtUtc?: string | null;
  shortScheduledAtUtc?: string | null;
  publishFull?: boolean;
  publishShort?: boolean;
}

const TERMINAL_STATUSES = new Set<RemakeDeliveryStatus>([
  'ReadyForReview',
  'Scheduled',
  'Published',
  'Failed',
  'Cancelled',
]);

export function isRemakeJobTerminal(status: RemakeDeliveryStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

@Injectable({ providedIn: 'root' })
export class RemakeAgentService {
  private readonly http = inject(HttpClient);
  private readonly mediaTicket = inject(MediaTicketService);
  private readonly base = `${environment.apiUrl}/api/remake-agent`;

  getConfig(): Observable<RemakeAgentConfig> {
    return this.http
      .get<ApiResponse<RemakeAgentConfig>>(`${this.base}/config`)
      .pipe(map((r) => this.unwrap(r)));
  }

  listJobs(limit = 40, silent = false): Observable<RemakeDeliveryJob[]> {
    const params = new HttpParams().set('limit', String(limit));
    return this.http
      .get<ApiResponse<RemakeDeliveryJob[]>>(`${this.base}/jobs`, {
        params,
        context: silent ? silentHttpContext() : undefined,
      })
      .pipe(map((r) => this.unwrap(r)));
  }

  getJob(id: string, silent = false): Observable<RemakeDeliveryJob> {
    return this.http
      .get<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}`, {
        context: silent ? silentHttpContext() : undefined,
      })
      .pipe(map((r) => this.unwrap(r)));
  }

  createJob(req: CreateRemakeJobRequest): Observable<RemakeDeliveryJob> {
    return this.http
      .post<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs`, req)
      .pipe(map((r) => this.unwrap(r)));
  }

  updateDraft(id: string, req: UpdateRemakeDraftRequest): Observable<RemakeDeliveryJob> {
    return this.http
      .put<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}`, req)
      .pipe(map((r) => this.unwrap(r)));
  }

  uploadBackdrop(id: string, file: File): Observable<RemakeDeliveryJob> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http
      .post<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}/backdrop`, form)
      .pipe(map((r) => this.unwrap(r)));
  }

  publish(id: string, req: PublishRemakeJobRequest = {}): Observable<RemakeDeliveryJob> {
    return this.http
      .post<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}/publish`, req)
      .pipe(map((r) => this.unwrap(r)));
  }

  retry(id: string): Observable<RemakeDeliveryJob> {
    return this.http
      .post<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}/retry`, {})
      .pipe(map((r) => this.unwrap(r)));
  }

  cancel(id: string): Observable<RemakeDeliveryJob> {
    return this.http
      .post<ApiResponse<RemakeDeliveryJob>>(`${this.base}/jobs/${encodeURIComponent(id)}/cancel`, {})
      .pipe(map((r) => this.unwrap(r)));
  }

  deleteJob(id: string): Observable<boolean> {
    return this.http
      .delete<ApiResponse<boolean>>(`${this.base}/jobs/${encodeURIComponent(id)}`)
      .pipe(map((r) => this.unwrap(r)));
  }

  mediaUrl(jobId: string, kind: RemakeMediaKind, cacheBust?: string): string {
    const raw = `${this.base}/jobs/${encodeURIComponent(jobId)}/media/${kind}${cacheBust ? `?v=${encodeURIComponent(cacheBust)}` : ''}`;
    return this.mediaTicket.sign(raw);
  }

  private unwrap<T>(res: ApiResponse<T>): T {
    if (!res?.success || res.data === undefined) {
      const msg = res?.errors?.[0]?.message || res?.message || 'Remake Agent request failed.';
      throw new Error(msg);
    }
    return res.data;
  }
}
