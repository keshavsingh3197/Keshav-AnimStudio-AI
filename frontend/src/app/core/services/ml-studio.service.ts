import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import {
  AiRoutingBanditReport,
  HighlightCandidate,
  MlEmotionLineResult,
  MlFeedbackSample,
  MlOverview,
  SemanticRecommendation,
  YouTubeMlPredictionReport,
} from '../models/ml.models';

@Injectable({ providedIn: 'root' })
export class MlStudioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/ml`;

  overview(): Observable<MlOverview> {
    return this.unwrap(this.http.get<ApiResponse<MlOverview>>(`${this.base}/overview`));
  }

  train(modelKey?: string | null): Observable<MlOverview> {
    return this.unwrap(this.http.post<ApiResponse<MlOverview>>(`${this.base}/train`, { modelKey: modelKey ?? null }));
  }

  predictYouTube(body: {
    channelId?: string | null;
    candidateTitles: string[];
    tags?: string[];
    durationSeconds: number;
    scheduledAtUtc?: string | null;
  }): Observable<YouTubeMlPredictionReport> {
    return this.unwrap(this.http.post<ApiResponse<YouTubeMlPredictionReport>>(`${this.base}/predict/youtube`, body));
  }

  predictEmotion(body: { lines?: string[]; projectId?: string | null }): Observable<MlEmotionLineResult[]> {
    return this.unwrap(this.http.post<ApiResponse<MlEmotionLineResult[]>>(`${this.base}/predict/emotion`, body));
  }

  submitEmotionFeedback(body: {
    text: string;
    predictedLabel?: string | null;
    correctedLabel: string;
    originalConfidence?: number | null;
  }): Observable<MlFeedbackSample> {
    return this.unwrap(this.http.post<ApiResponse<MlFeedbackSample>>(`${this.base}/feedback/emotion`, body));
  }

  listFeedback(modelKey?: string, limit = 100): Observable<MlFeedbackSample[]> {
    let params = new HttpParams().set('limit', String(limit));
    if (modelKey) params = params.set('modelKey', modelKey);
    return this.unwrap(this.http.get<ApiResponse<MlFeedbackSample[]>>(`${this.base}/feedback`, { params }));
  }

  deleteFeedback(id: string): Observable<{ deleted: boolean }> {
    return this.unwrap(this.http.delete<ApiResponse<{ deleted: boolean }>>(`${this.base}/feedback/${encodeURIComponent(id)}`));
  }

  recommendSemantic(body: {
    query: string;
    itemTypes?: string[];
    topK?: number;
  }): Observable<SemanticRecommendation[]> {
    return this.unwrap(this.http.post<ApiResponse<SemanticRecommendation[]>>(`${this.base}/recommend/semantic`, body));
  }

  predictHighlights(body: {
    projectId?: string | null;
    rawScript?: string | null;
    topK?: number;
  }): Observable<HighlightCandidate[]> {
    return this.unwrap(this.http.post<ApiResponse<HighlightCandidate[]>>(`${this.base}/predict/highlights`, body));
  }

  aiRouting(): Observable<AiRoutingBanditReport> {
    return this.unwrap(this.http.get<ApiResponse<AiRoutingBanditReport>>(`${this.base}/ai-routing`));
  }

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(
      map((res) => {
        if (!res.success || res.data === undefined) {
          throw new Error(res.message || 'Machine Learning request failed.');
        }
        return res.data;
      }),
    );
  }
}
