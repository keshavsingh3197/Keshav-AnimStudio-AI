import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { silentHttpContext } from '../interceptors/loading.interceptor';

export interface OmniSwapEnvStatus {
  pythonAvailable: boolean;
  ffmpegAvailable: boolean;
  ytDlpAvailable: boolean;
  geminiKeyConfigured: boolean;
  runnerFound: boolean;
}

export interface OmniSwapChunk {
  index: number;
  start: number;
  duration: number;
  status: string;
  output: string;
}

export interface OmniSwapJob {
  jobId: string;
  stage: string;
  progress: number;
  error?: string | null;
  sourceTitle: string;
  aspectRatio: string;
  duration: number;
  refImages: string[];
  chunks: OmniSwapChunk[];
  finalVideo?: string | null;
  thumbnail?: string | null;
  logs: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface StartOmniSwapPayload {
  sourceUrl: string;
  title?: string;
  referencePrompts: string[];
  swapPrompt?: string;
  backgroundPrompt?: string;
  aspectRatio: string;
  chunkSeconds: number;
  concurrency: number;
  cropTextBars: boolean;
  thumbTopText?: string;
  thumbBottomText?: string;
}

@Injectable({ providedIn: 'root' })
export class OmniSwapService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  getStatus(): Observable<OmniSwapEnvStatus> {
    return this.http
      .get<ApiResponse<OmniSwapEnvStatus>>(`${this.base}/api/omni-swap/status`, {
        context: silentHttpContext(),
      })
      .pipe(map((r) => r.data as OmniSwapEnvStatus));
  }

  listJobs(): Observable<OmniSwapJob[]> {
    return this.http
      .get<ApiResponse<OmniSwapJob[]>>(`${this.base}/api/omni-swap/jobs`, {
        context: silentHttpContext(),
      })
      .pipe(map((r) => (r.data ?? []) as OmniSwapJob[]));
  }

  getJob(jobId: string): Observable<OmniSwapJob> {
    return this.http
      .get<ApiResponse<OmniSwapJob>>(`${this.base}/api/omni-swap/jobs/${encodeURIComponent(jobId)}`, {
        context: silentHttpContext(),
      })
      .pipe(map((r) => r.data as OmniSwapJob));
  }

  startFromUrl(payload: StartOmniSwapPayload): Observable<{ jobId: string; stage: string }> {
    return this.http
      .post<ApiResponse<{ jobId: string; stage: string }>>(`${this.base}/api/omni-swap/jobs`, payload)
      .pipe(map((r) => r.data as { jobId: string; stage: string }));
  }

  startFromUpload(file: File, payload: Omit<StartOmniSwapPayload, 'sourceUrl'>): Observable<{ jobId: string; stage: string }> {
    const fd = new FormData();
    fd.append('video', file, file.name);
    if (payload.title) fd.append('title', payload.title);
    fd.append('referencePromptsJson', JSON.stringify(payload.referencePrompts));
    if (payload.swapPrompt) fd.append('swapPrompt', payload.swapPrompt);
    if (payload.backgroundPrompt) fd.append('backgroundPrompt', payload.backgroundPrompt);
    fd.append('aspectRatio', payload.aspectRatio);
    fd.append('chunkSeconds', String(payload.chunkSeconds));
    fd.append('concurrency', String(payload.concurrency));
    fd.append('cropTextBars', String(payload.cropTextBars));
    if (payload.thumbTopText) fd.append('thumbTopText', payload.thumbTopText);
    if (payload.thumbBottomText) fd.append('thumbBottomText', payload.thumbBottomText);

    return this.http
      .post<ApiResponse<{ jobId: string; stage: string }>>(`${this.base}/api/omni-swap/upload`, fd)
      .pipe(map((r) => r.data as { jobId: string; stage: string }));
  }

  mediaUrl(jobId: string, fileName: string): string {
    return `${this.base}/api/omni-swap/jobs/${encodeURIComponent(jobId)}/media/${encodeURIComponent(fileName)}`;
  }
}
