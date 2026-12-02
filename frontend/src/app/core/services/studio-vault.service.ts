import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { MediaTicketService } from './media-ticket.service';

export interface VaultCharacterPreset {
  id: string;
  label: string;
  category: string;
  defaultName: string;
  aliasesCsv: string;
  description: string;
  hair: string;
  clothes: string;
  additionalDetails: string;
  voicePreset: string;
  subtitleColorHex: string;
}

export interface VaultBackgroundPreset {
  settingKey: string;
  label: string;
  category: string;
  subject: string;
  defaultTimeOfDay: string;
}

export interface VaultCharacterDto {
  id: string;
  projectId: string;
  projectName: string;
  isSharedVault: boolean;
  name: string;
  description: string | null;
  aliases: string[];
  closedMouthAssetId: string | null;
  closedMouthUrl: string | null;
  openMouthAssetId: string | null;
  openMouthUrl: string | null;
  subtitleColorHex: string | null;
  age: number | null;
  gender: string | null;
  hair: string | null;
  clothes: string | null;
  additionalDetails: string | null;
  voicePreset: string | null;
  isNarrator: boolean;
  updatedAt: string;
}

export interface VaultBackgroundDto {
  assetId: string;
  projectId: string;
  projectName: string;
  isSharedVault: boolean;
  name: string;
  url: string;
  width: number | null;
  height: number | null;
  sourceProvider: string | null;
  settingTag: string | null;
  createdAt: string;
}

export interface VaultOverview {
  characterProjectId: string;
  backgroundProjectId: string;
  imageAiAvailable: boolean;
  imageEditAvailable: boolean;
  imageProviderLabel: string | null;
  characters: VaultCharacterDto[];
  backgrounds: VaultBackgroundDto[];
  characterPresets: VaultCharacterPreset[];
  backgroundPresets: VaultBackgroundPreset[];
}

export interface VaultPromptPackage {
  prompt: string;
  negativePrompt: string;
  openMouthPrompt: string;
  aspectRatio: string;
  width: number;
  height: number;
  workflowGuide: string;
}

export interface VaultBackgroundPromptResult {
  prompt: string;
  negativePrompt: string;
  aspectRatio: string;
  width: number;
  height: number;
  workflowGuide: string;
}

export interface VaultCharacterPromptRequest {
  name: string;
  presetId?: string | null;
  style?: string;
  aspectRatio?: string;
  gender?: string | null;
  age?: number | null;
  hair?: string | null;
  clothes?: string | null;
  additionalDetails?: string | null;
  transparentBackdrop?: boolean;
}

export interface VaultCharacterUpsertRequest {
  name: string;
  description?: string | null;
  aliases?: string[];
  closedMouthAssetId?: string | null;
  openMouthAssetId?: string | null;
  subtitleColorHex?: string | null;
  age?: number | null;
  gender?: string | null;
  hair?: string | null;
  clothes?: string | null;
  additionalDetails?: string | null;
  voicePreset?: string | null;
}

export interface VaultCharacterGenerateRequest {
  name: string;
  presetId?: string | null;
  style?: string;
  aspectRatio?: string;
  prompt?: string | null;
  negativePrompt?: string | null;
  generateOpenMouthToo?: boolean;
  aliases?: string[];
  description?: string | null;
  subtitleColorHex?: string | null;
  age?: number | null;
  gender?: string | null;
  hair?: string | null;
  clothes?: string | null;
  additionalDetails?: string | null;
  voicePreset?: string | null;
  existingCharacterId?: string | null;
}

export interface VaultBackgroundPromptRequest {
  setting?: string;
  subject?: string | null;
  timeOfDay?: string;
  format?: string;
  moodTone?: string;
}

export interface VaultBackgroundGenerateRequest {
  name: string;
  setting?: string;
  subject?: string | null;
  timeOfDay?: string;
  format?: string;
  moodTone?: string;
  prompt?: string | null;
  negativePrompt?: string | null;
}

@Injectable({ providedIn: 'root' })
export class StudioVaultService {
  private readonly http = inject(HttpClient);
  private readonly media = inject(MediaTicketService);
  private readonly base = environment.apiUrl;

  overview(): Observable<VaultOverview> {
    return this.unwrap(this.http.get<ApiResponse<VaultOverview>>(`${this.base}/api/studio-vault/overview`));
  }

  buildCharacterPrompt(body: VaultCharacterPromptRequest): Observable<VaultPromptPackage> {
    return this.unwrap(this.http.post<ApiResponse<VaultPromptPackage>>(`${this.base}/api/studio-vault/characters/prompt`, body));
  }

  generateCharacter(body: VaultCharacterGenerateRequest): Observable<VaultCharacterDto> {
    return this.unwrap(this.http.post<ApiResponse<VaultCharacterDto>>(`${this.base}/api/studio-vault/characters/generate`, body));
  }

  createCharacter(body: VaultCharacterUpsertRequest): Observable<VaultCharacterDto> {
    return this.unwrap(this.http.post<ApiResponse<VaultCharacterDto>>(`${this.base}/api/studio-vault/characters`, body));
  }

  updateCharacter(characterId: string, body: VaultCharacterUpsertRequest): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.put<ApiResponse<VaultCharacterDto>>(`${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}`, body),
    );
  }

  uploadCharacterSprite(characterId: string, mouth: 'closed' | 'open', file: File): Observable<VaultCharacterDto> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.unwrap(
      this.http.post<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/sprite?mouth=${mouth}`,
        form,
      ),
    );
  }

  generateOpenMouth(characterId: string): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.post<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/generate-open-mouth`,
        {},
      ),
    );
  }

  deleteCharacter(characterId: string): Observable<unknown> {
    return this.unwrap(this.http.delete<ApiResponse<unknown>>(`${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}`));
  }

  buildBackgroundPrompt(body: VaultBackgroundPromptRequest): Observable<VaultBackgroundPromptResult> {
    return this.unwrap(this.http.post<ApiResponse<VaultBackgroundPromptResult>>(`${this.base}/api/studio-vault/backgrounds/prompt`, body));
  }

  generateBackground(body: VaultBackgroundGenerateRequest): Observable<VaultBackgroundDto> {
    return this.unwrap(this.http.post<ApiResponse<VaultBackgroundDto>>(`${this.base}/api/studio-vault/backgrounds/generate`, body));
  }

  uploadBackground(file: File, title?: string | null, settingTag?: string | null): Observable<VaultBackgroundDto> {
    const form = new FormData();
    form.append('file', file, file.name);
    if (title?.trim()) form.append('title', title.trim());
    if (settingTag?.trim()) form.append('settingTag', settingTag.trim());
    return this.unwrap(this.http.post<ApiResponse<VaultBackgroundDto>>(`${this.base}/api/studio-vault/backgrounds/upload`, form));
  }

  renameBackground(assetId: string, name: string): Observable<VaultBackgroundDto> {
    return this.unwrap(
      this.http.put<ApiResponse<VaultBackgroundDto>>(`${this.base}/api/studio-vault/backgrounds/${encodeURIComponent(assetId)}`, { name }),
    );
  }

  deleteBackground(assetId: string): Observable<unknown> {
    return this.unwrap(this.http.delete<ApiResponse<unknown>>(`${this.base}/api/studio-vault/backgrounds/${encodeURIComponent(assetId)}`));
  }

  assetUrl(relativeUrl: string | null): string | null {
    if (!relativeUrl) return null;
    const abs = relativeUrl.startsWith('http')
      ? relativeUrl
      : `${this.base}${relativeUrl.startsWith('/') ? relativeUrl : '/' + relativeUrl}`;
    return this.media.sign(abs);
  }

  private unwrap<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    return source.pipe(map((r) => r.data as T));
  }
}
