import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';

export type MovieScriptKind = 'draft' | 'saved';

/** A kept version of a Live movie script, without its text. */
export interface MovieScriptVersionSummary {
  id: string;
  movieId: string;
  movieTitle: string;
  kind: MovieScriptKind;
  label: string;
  characters: number;
  createdAtUtc: string;
}

export interface MovieScriptVersionDto {
  id: string;
  movieId: string;
  movieTitle: string;
  kind: MovieScriptKind;
  label: string;
  script: string;
  createdAtUtc: string;
}

export interface MovieScriptMovieSummary {
  movieId: string;
  title: string;
  updatedAtUtc: string;
  versions: number;
  saved: number;
}

/** A Live movie script written by the video model from one of your own YouTube videos. */
export interface OwnVideoScriptDto {
  videoId: string;
  channelTitle: string;
  videoTitle: string;
  script: string;
  model: string | null;
}

/** Drafts and saved versions of the Live movie's script, kept on the signed-in person's account. */
@Injectable({ providedIn: 'root' })
export class MovieScriptService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/movie-scripts`;

  movies(): Observable<MovieScriptMovieSummary[]> {
    return this.http.get<ApiResponse<MovieScriptMovieSummary[]>>(this.base).pipe(map((r) => r.data ?? []));
  }

  versions(movieId: string): Observable<MovieScriptVersionSummary[]> {
    return this.http
      .get<ApiResponse<MovieScriptVersionSummary[]>>(`${this.base}/${encodeURIComponent(movieId)}/versions`)
      .pipe(map((r) => r.data ?? []));
  }

  keep(movieId: string, body: { kind: MovieScriptKind; label?: string; title?: string; script: string }): Observable<MovieScriptVersionSummary> {
    return this.http
      .post<ApiResponse<MovieScriptVersionSummary>>(`${this.base}/${encodeURIComponent(movieId)}/versions`, body)
      .pipe(map((r) => r.data as MovieScriptVersionSummary));
  }

  /** Renames a version, or keeps a draft as a saved version. */
  update(id: string, body: { kind?: MovieScriptKind; label?: string }): Observable<MovieScriptVersionSummary> {
    return this.http
      .patch<ApiResponse<MovieScriptVersionSummary>>(`${this.base}/versions/${encodeURIComponent(id)}`, body)
      .pipe(map((r) => r.data as MovieScriptVersionSummary));
  }

  remove(id: string): Observable<boolean> {
    return this.http.delete<ApiResponse<boolean>>(`${this.base}/versions/${encodeURIComponent(id)}`).pipe(map((r) => !!r.data));
  }

  renameMovie(movieId: string, title: string): Observable<number> {
    return this.http.patch<ApiResponse<number>>(`${this.base}/${encodeURIComponent(movieId)}`, { title }).pipe(map((r) => r.data ?? 0));
  }

  removeMovie(movieId: string): Observable<number> {
    return this.http.delete<ApiResponse<number>>(`${this.base}/${encodeURIComponent(movieId)}`).pipe(map((r) => r.data ?? 0));
  }

  /**
   * Has the video model watch one of your own videos (on a channel you connected) and write it as a script in the
   * format of `guide`. Any other video is refused by the server.
   */
  fromMyVideo(body: { link: string; style: '2d' | '3d'; guide: string }): Observable<OwnVideoScriptDto> {
    return this.http
      .post<ApiResponse<OwnVideoScriptDto>>(`${this.base}/from-my-video`, body)
      .pipe(map((r) => r.data as OwnVideoScriptDto));
  }

  get(id: string): Observable<MovieScriptVersionDto> {
    return this.http
      .get<ApiResponse<MovieScriptVersionDto>>(`${this.base}/versions/${encodeURIComponent(id)}`)
      .pipe(map((r) => r.data as MovieScriptVersionDto));
  }
}
