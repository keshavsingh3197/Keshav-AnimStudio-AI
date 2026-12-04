import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';

interface ApiResponse<T> {
  data?: T;
}

export type KitKind = 'Character' | 'Prop' | 'Set';

export interface KitColors {
  hair?: string | null;
  skin?: string | null;
  top?: string | null;
  lower?: string | null;
  shoes?: string | null;
}

export interface KitLookSuggestion {
  look: string;
  role?: string | null;
  colors?: KitColors | null;
}

export interface KitItem {
  id: string;
  projectId: string;
  kind: KitKind;
  name: string;
  keywords: string[];
  look?: string | null;
  role?: string | null;
  colors: KitColors;
  baseProp?: string | null;
  colorHex?: string | null;
  grip?: string | null;
  sizeMeters: number;
  scale: number;
  settings: string[];
  hasModel: boolean;
  modelFileName?: string | null;
  modelSizeBytes: number;
  referenceAssetIds: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface KitItemInput {
  kind: KitKind;
  name: string;
  keywords?: string[];
  look?: string | null;
  role?: string | null;
  colors?: KitColors;
  baseProp?: string | null;
  colorHex?: string | null;
  grip?: string | null;
  sizeMeters?: number;
  scale?: number;
  settings?: string[];
  referenceAssetIds?: Record<string, string>;
}

export interface BuiltInProp {
  id: string;
  label: string;
  hindi: string;
  grip: string;
  group: string;
}

export interface KitCatalog {
  props: BuiltInProp[];
  grips: string[];
  roles: string[];
  referenceViews: string[];
  settings: string[];
}

/** The project's 3D Kit: characters, props and sets for the 3D renderer. */
@Injectable({ providedIn: 'root' })
export class KitService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private unwrap<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    return source.pipe(map((r) => r.data as T));
  }

  catalog(): Observable<KitCatalog> {
    return this.unwrap(this.http.get<ApiResponse<KitCatalog>>(`${this.base}/api/kit/catalog`));
  }

  list(projectId: string): Observable<KitItem[]> {
    return this.unwrap(this.http.get<ApiResponse<KitItem[]>>(`${this.base}/api/projects/${encodeURIComponent(projectId)}/kit`));
  }

  create(projectId: string, input: KitItemInput): Observable<KitItem> {
    return this.unwrap(this.http.post<ApiResponse<KitItem>>(`${this.base}/api/projects/${encodeURIComponent(projectId)}/kit`, input));
  }

  update(id: string, input: KitItemInput): Observable<KitItem> {
    return this.unwrap(this.http.put<ApiResponse<KitItem>>(`${this.base}/api/kit/${encodeURIComponent(id)}`, input));
  }

  remove(id: string): Observable<unknown> {
    return this.unwrap(this.http.delete<ApiResponse<unknown>>(`${this.base}/api/kit/${encodeURIComponent(id)}`));
  }

  uploadModel(id: string, file: File): Observable<KitItem> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.unwrap(this.http.post<ApiResponse<KitItem>>(`${this.base}/api/kit/${encodeURIComponent(id)}/model`, form));
  }

  removeModel(id: string): Observable<KitItem> {
    return this.unwrap(this.http.delete<ApiResponse<KitItem>>(`${this.base}/api/kit/${encodeURIComponent(id)}/model`));
  }

  downloadModel(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/api/kit/${encodeURIComponent(id)}/model`, { responseType: 'blob' });
  }

  downloadCard(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/api/kit/${encodeURIComponent(id)}/card`, { responseType: 'blob' });
  }

  importCard(projectId: string, card: string): Observable<KitItem> {
    return this.unwrap(this.http.post<ApiResponse<KitItem>>(`${this.base}/api/projects/${encodeURIComponent(projectId)}/kit/import-card`, { card }));
  }

  generate(projectId: string, script: string, includeProps: boolean): Observable<KitItem[]> {
    return this.unwrap(this.http.post<ApiResponse<KitItem[]>>(
      `${this.base}/api/projects/${encodeURIComponent(projectId)}/kit/generate`, { script, includeProps }));
  }

  /** Sends the picture to Gemini for a look, role and colours to review; nothing is saved. */
  describePicture(projectId: string, assetId: string): Observable<KitLookSuggestion | null> {
    return this.unwrap(this.http.post<ApiResponse<KitLookSuggestion | null>>(
      `${this.base}/api/projects/${encodeURIComponent(projectId)}/kit/describe-picture`, { assetId }));
  }

  readColors(projectId: string, assetId: string): Observable<KitColors | null> {
    return this.unwrap(this.http.post<ApiResponse<KitColors | null>>(
      `${this.base}/api/projects/${encodeURIComponent(projectId)}/kit/read-colors`, { assetId }));
  }
}
