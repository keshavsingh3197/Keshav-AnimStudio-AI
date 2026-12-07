import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { ChannelStyleIdeasBody, ChannelStyleListItem, ChannelStyleProfile } from '../models/channel-style.models';

@Injectable({ providedIn: 'root' })
export class ChannelStyleService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/ml/channel-style`;

  list(): Observable<ChannelStyleListItem[]> {
    return this.unwrap(this.http.get<ApiResponse<ChannelStyleListItem[]>>(this.base));
  }

  get(id: string): Observable<ChannelStyleProfile> {
    return this.unwrap(this.http.get<ApiResponse<ChannelStyleProfile>>(`${this.base}/${encodeURIComponent(id)}`));
  }

  study(channel: string, videoAnalysisPermitted: boolean, fresh = false): Observable<ChannelStyleProfile> {
    return this.unwrap(
      this.http.post<ApiResponse<ChannelStyleProfile>>(`${this.base}/study`, { channel, videoAnalysisPermitted, fresh }),
    );
  }

  analyseNext(id: string): Observable<ChannelStyleProfile> {
    return this.unwrap(this.http.post<ApiResponse<ChannelStyleProfile>>(`${this.base}/${encodeURIComponent(id)}/analyse-next`, {}));
  }

  resetReads(id: string): Observable<ChannelStyleProfile> {
    return this.unwrap(this.http.post<ApiResponse<ChannelStyleProfile>>(`${this.base}/${encodeURIComponent(id)}/reset-reads`, {}));
  }

  ideas(id: string, body: ChannelStyleIdeasBody): Observable<ChannelStyleProfile> {
    return this.unwrap(this.http.post<ApiResponse<ChannelStyleProfile>>(`${this.base}/${encodeURIComponent(id)}/ideas`, body));
  }

  linkStory(id: string, ideaId: string, storyRunId: string): Observable<ChannelStyleProfile> {
    return this.unwrap(
      this.http.post<ApiResponse<ChannelStyleProfile>>(
        `${this.base}/${encodeURIComponent(id)}/ideas/${encodeURIComponent(ideaId)}/story`,
        { storyRunId },
      ),
    );
  }

  delete(id: string): Observable<{ deleted: boolean }> {
    return this.unwrap(this.http.delete<ApiResponse<{ deleted: boolean }>>(`${this.base}/${encodeURIComponent(id)}`));
  }

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(
      map((res) => {
        if (!res.success || res.data === undefined) throw new Error(res.message || 'Channel style request failed.');
        return res.data;
      }),
    );
  }
}
