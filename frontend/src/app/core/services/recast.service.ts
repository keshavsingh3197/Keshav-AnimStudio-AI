import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';

interface ApiResponse<T> {
  data?: T;
}

/** Voices a recast keeps apart, matching the server's limit (one per character the 3D stage shows). */
export const MAX_RECAST_SPEAKERS = 12;

export type RecastSpeakerSource = 'Single' | 'Labels' | 'Markers' | 'Ai' | 'Guessed';

export interface RecastVocabulary {
  emotions: string[];
  actions: string[];
  shots: string[];
  settings: string[];
  times: string[];
  roles: string[];
  /** Scene effects (rain, lightning, dust...). Missing from an older server. */
  effects?: string[];
  /** Sound cues a line can carry (thunder, explosion...). Missing from an older server. */
  sounds?: string[];
}

export interface RecastSource {
  scriptId: string;
  ingestId: string;
  title: string;
  sourceKind: string;
  lineCount: number;
  totalSeconds: number;
  createdAt: string;
}

export interface RecastSpeaker {
  key: string;
  label: string;
  lineCount: number;
  wordCount: number;
  sample: string | null;
}

export interface RecastScene {
  index: number;
  startSeconds: number;
  endSeconds: number;
  setting: string;
  time: string;
  mood: string | null;
  /** Weather and atmosphere for the scene; null for a calm scene. */
  effects?: string[] | null;
}

export interface RecastLine {
  index: number;
  scene: number;
  speaker: string;
  text: string;
  emotion: string;
  action: string | null;
  shot: string | null;
  startSeconds: number;
  endSeconds: number;
  /** A sound played on the line (thunder, explosion...), or null. */
  sfx?: string | null;
  /** Effects the line's caption sound tags called for; read only, its scene shows them. */
  effects?: string[] | null;
}

export interface RecastDraft {
  scriptId: string;
  title: string;
  speakers: RecastSpeaker[];
  scenes: RecastScene[];
  lines: RecastLine[];
  speakerSource: RecastSpeakerSource;
  usedAi: boolean;
  warnings: string[];
}

export interface RecastCastChoice {
  speakerKey: string;
  name: string;
  role?: string | null;
  look?: string | null;
}

export interface RecastComposeInput {
  title: string;
  scenes: RecastScene[];
  lines: RecastLine[];
  cast: RecastCastChoice[];
  includeScenes: number[] | null;
}

export interface RecastComposeResult {
  title: string;
  script: string;
  lineCount: number;
  sceneCount: number;
  estimatedSeconds: number;
  castNames: string[];
  warnings: string[];
}

/** "Video → our cast": recasts an imported transcript with the project's own characters. */
@Injectable({ providedIn: 'root' })
export class RecastService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private unwrap<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    return source.pipe(map((r) => r.data as T));
  }

  private project(projectId: string): string {
    return `${this.base}/api/projects/${encodeURIComponent(projectId)}/recast`;
  }

  vocabulary(): Observable<RecastVocabulary> {
    return this.unwrap(this.http.get<ApiResponse<RecastVocabulary>>(`${this.base}/api/recast/vocabulary`));
  }

  sources(projectId: string): Observable<RecastSource[]> {
    return this.unwrap(this.http.get<ApiResponse<RecastSource[]>>(`${this.project(projectId)}/sources`));
  }

  analyze(projectId: string, scriptId: string, useAi: boolean): Observable<RecastDraft> {
    return this.unwrap(this.http.post<ApiResponse<RecastDraft>>(`${this.project(projectId)}/analyze`, { scriptId, useAi }));
  }

  compose(projectId: string, input: RecastComposeInput): Observable<RecastComposeResult> {
    return this.unwrap(this.http.post<ApiResponse<RecastComposeResult>>(`${this.project(projectId)}/compose`, input));
  }
}
