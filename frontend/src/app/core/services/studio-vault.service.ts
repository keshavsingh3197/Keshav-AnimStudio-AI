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
  /** Layered puppet parts per view (front, left, right); absent until made in the Vault. */
  puppetViews?: VaultPuppetViewDto[] | null;
  /** What the character wears from the 2D wardrobe (video-cartoon/cartoon-wardrobe.ts). */
  outfit?: VaultOutfitPieceDto[] | null;
  /** The design sheet: who they are, how they move and speak, and (for a deity) whose iconography they carry. */
  design?: VaultCharacterDesignDto | null;
  /** Drawn as their own head on a plain body the wardrobe dresses, instead of their picture's clothed body. */
  plainBody?: boolean;
  /** The character made bare (no glasses, hat, jewellery, tie or clothes), for the plain body; null until made. */
  bareClosedMouthUrl?: string | null;
  bareOpenMouthUrl?: string | null;
}

export interface VaultCharacterDesignDto {
  personality: string | null;
  movementStyle: string | null;
  speakingStyle: string | null;
  palette: string[];
  props: string[];
  catchphrases: string[];
  /** The speech engine family (gemini, openai, kokoro) of the voice Story Agent speaks them in. */
  speechVoiceFamily: string | null;
  speechVoiceId: string | null;
  /** A deity of the canon (design-options), whose sourced iconography and voice the character takes. */
  canonId: string | null;
  /** Mood and personality dials by id (cheerful, temper, energy, warmth, confidence), 0-100; a missing one is the middle. */
  traits?: Record<string, number> | null;
}

export interface CharacterTrait {
  id: string;
  low: string;
  high: string;
  lowManner: string;
  highManner: string;
}

export interface SpeechVoiceOption {
  family: string;
  voiceId: string;
  gender: string;
  age: string;
  language: string | null;
}

/** Text: stated in the named scripture; Tradition: temple and painting iconography, not a verse. */
export type CanonBasis = 'Text' | 'Tradition';

export interface CanonFact {
  kind: string;
  fact: string;
  basis: CanonBasis;
  textId: string | null;
  where: string | null;
  note: string | null;
}

export interface DeityEntry {
  id: string;
  name: string;
  nameHindi: string;
  aliases: string[];
  facts: CanonFact[];
  voicePreset: string;
  movementStyle: string;
}

export interface VaultDesignOptions {
  movementStyles: string[];
  speechVoices: SpeechVoiceOption[];
  canon: DeityEntry[];
  textTitles?: Record<string, string> | null;
  traits?: CharacterTrait[] | null;
}

export interface VaultOutfitPieceDto {
  itemId: string;
  colour: string;
  scale: number;
  dx: number;
  dy: number;
}

export type VaultPuppetViewName = 'front' | 'left' | 'right';

export interface VaultPuppetPartDto {
  id: string;
  assetId: string;
  url: string;
  openAssetId: string | null;
  openUrl: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VaultPuppetJointDto {
  name: string;
  x: number;
  y: number;
}

export interface VaultPuppetViewDto {
  view: VaultPuppetViewName;
  sourceAssetId: string | null;
  sourceUrl: string | null;
  width: number;
  height: number;
  joints: VaultPuppetJointDto[];
  parts: VaultPuppetPartDto[];
  updatedAt: string;
}

export interface VaultPuppetLayout {
  width: number;
  height: number;
  sourceAssetId: string | null;
  joints: VaultPuppetJointDto[];
  parts: { id: string; x: number; y: number; width: number; height: number; hasOpenMouth: boolean }[];
}

export interface VaultPuppetSourceDto {
  view: VaultPuppetViewName;
  assetId: string;
  url: string;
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
  /** Made bare (plain vest and shorts, nothing worn) to be dressed in the wardrobe. */
  bare?: boolean;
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
  /** Made bare (plain vest and shorts, nothing worn) and put on the plain body, to be dressed in the wardrobe. */
  bare?: boolean;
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

  /** Has the image AI draw the character in a puppet view (three-quarter left or right, or a parts-friendly front). */
  generatePuppetSource(characterId: string, view: VaultPuppetViewName): Observable<VaultPuppetSourceDto> {
    return this.unwrap(
      this.http.post<ApiResponse<VaultPuppetSourceDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/puppet/${view}/source`,
        {},
      ),
    );
  }

  /** Saves one view's part pictures (PNG blobs keyed by part id) with their layout. */
  savePuppetView(
    characterId: string, view: VaultPuppetViewName, layout: VaultPuppetLayout,
    parts: ReadonlyMap<string, Blob>, openHead: Blob | null,
  ): Observable<VaultCharacterDto> {
    const form = new FormData();
    form.append('layout', JSON.stringify(layout));
    for (const [id, blob] of parts) form.append(`part:${id}`, blob, `${id}.png`);
    if (openHead) form.append('open:head', openHead, 'head-open.png');
    return this.unwrap(
      this.http.post<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/puppet/${view}`,
        form,
      ),
    );
  }

  /** Replaces what the character wears from the wardrobe. */
  saveOutfit(characterId: string, pieces: readonly VaultOutfitPieceDto[], plainBody?: boolean): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.put<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/outfit`, { pieces, plainBody }),
    );
  }

  /** Makes a bare copy of the character's picture with the image editor and puts them on the plain body. */
  makeBare(characterId: string): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.post<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/bare`, {}),
    );
  }

  /** Replaces the character's design sheet; null clears it. */
  saveDesign(characterId: string, design: VaultCharacterDesignDto | null): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.put<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/design`, design),
    );
  }

  /** What a design sheet can hold: ways of moving, speech voices, and the deities with their sourced attributes. */
  designOptions(): Observable<VaultDesignOptions> {
    return this.unwrap(this.http.get<ApiResponse<VaultDesignOptions>>(`${this.base}/api/studio-vault/design-options`));
  }

  deletePuppetView(characterId: string, view: VaultPuppetViewName): Observable<VaultCharacterDto> {
    return this.unwrap(
      this.http.delete<ApiResponse<VaultCharacterDto>>(
        `${this.base}/api/studio-vault/characters/${encodeURIComponent(characterId)}/puppet/${view}`,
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
