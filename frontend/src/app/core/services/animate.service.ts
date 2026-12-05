import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';

export type AnimateFormat = 'landscape' | 'vertical' | 'square';
export type ProceduralResolution = '720p' | '1080p';
export type ProceduralRenderEngine = 'Auto' | 'Godot3D' | 'WebGl3D' | 'Unity3D' | 'CpuFast';
export type ProceduralVfxStyle = 'Auto' | 'DivineAura' | 'ComedyBurst' | 'CinematicDrama' | 'CyberNeon';
export type ProceduralSceneTheme =
  | 'Auto'
  | 'VedicTempleSunrise3D'
  | 'CosmosSacred3D'
  | 'HistoryChronicle3D'
  | 'NeonCyberGrid3D'
  | 'SereneNatureGlow'
  | 'ComedyStage3D';

export interface EngineCapabilityInfo {
  engine: ProceduralRenderEngine;
  id: string;
  name: string;
  badge: string;
  description: string;
  isAvailable: boolean;
  executablePath?: string | null;
  unavailableReason?: string | null;
  setupHint?: string | null;
  /** The engine to suggest first. */
  isRecommended?: boolean | null;
  /** The engine new "make a video" boxes open on, set in Settings → Video engine. */
  isDefault?: boolean | null;
}

export interface ProceduralThemePreset {
  id: string;
  theme: ProceduralSceneTheme;
  name: string;
  bestFor: string;
  accentHex: string;
  description: string;
}

export interface ProceduralVideoGenerationRequest {
  title: string;
  prompt?: string | null;
  script?: string | null;
  theme: ProceduralSceneTheme;
  format: AnimateFormat;
  resolution: ProceduralResolution;
  durationSeconds: number;
  includeCaptions: boolean;
  includeAmbientAudio: boolean;
  language: string;
  footerLabel?: string | null;
  saveAsRenderJob?: boolean;
  renderEngine?: ProceduralRenderEngine;
  vfxStyle?: ProceduralVfxStyle;
  enableDynamicCamera?: boolean;
  includeSpeech?: boolean;
  speechProviderId?: string | null;
  speakerAVoiceId?: string | null;
  speakerBVoiceId?: string | null;
  voiceProfileId?: string | null;
  enableCharacterDialogue?: boolean;
  speakerAName?: string | null;
  speakerBName?: string | null;
  enableComedySfx?: boolean;
  followScriptExactly?: boolean;
  /** Renders inside this project, so its 3D Kit characters, props and sets apply. */
  projectId?: string | null;
  /** Header badge text; without it the badge comes from the event palette. */
  topCategoryLabel?: string | null;
}

export interface ProceduralVideoResponse {
  renderJobId: string | null;
  projectId: string | null;
  resolvedTheme: ProceduralSceneTheme;
  themeDisplayName: string;
  width: number;
  height: number;
  durationSeconds: number;
  sizeBytes: number;
  previewUrl: string | null;
  downloadUrl: string | null;
  summary: string;
  engineUsed?: string | null;
  speechWarning?: string | null;
}

/** How a still moves and looks. Focus is percent of the frame, as the editor's image clips use. */
export interface AnimatePlan {
  motion: string;
  intensity: number;
  focusX: number;
  focusY: number;
  easing: string;
  look: string;
  vignette: boolean;
  grain: boolean;
  cinemaBars: boolean;
  durationSeconds: number;
  format: AnimateFormat;
  summary: string;
}

export interface AnimatePlanResult extends AnimatePlan {
  /** The AI provider that planned it, or `built-in` for the keyword reader. */
  plannedBy: string;
  note: string | null;
}

export interface HardwareDeviceInfo {
  hostName: string;
  osDescription: string;
  architecture: string;
  cpuName: string;
  logicalCores: number;
  ramTotalGb: number;
  gpuName: string;
  gpuVramGb: number | null;
  gpuDriver: string | null;
  hasNvidiaCuda: boolean;
  hasIntelQuickSync: boolean;
  ffmpegAvailable: boolean;
  ffmpegVersion: string | null;
  hardwareEncoder: string | null;
  comfyUiReachable: boolean;
  comfyUiSummary: string | null;
  cloudGpuConnected: boolean;
  cloudGpuStatus: string | null;
  installedTools: string[];
  probedAt: string;
}

export interface AnimationModelInfo {
  id: string;
  name: string;
  mode: 'video' | 'image' | '3d';
  engineFamily: string;
  deviceTarget: string;
  available: boolean;
  status: string;
  unavailableReason: string | null;
  setupHint: string | null;
  speedTier: string;
  description: string;
  tags: string[];
}

export interface DeviceAndModelsResponse {
  device: HardwareDeviceInfo;
  models: AnimationModelInfo[];
}

export interface ExtractedSceneFrameDto {
  index: number;
  timestampSeconds: number;
  dataUrl: string;
}

export interface Extract3DScenesResponse {
  ticketId: string;
  sourceType: 'image' | 'video' | 'youtube';
  title: string | null;
  durationSeconds: number;
  hasAudio: boolean;
  frames: ExtractedSceneFrameDto[];
}

export interface Scene3DBlueprint {
  characters: string;
  objectsAndProps: string;
  background: string;
  cameraAndLighting: string;
  promptSummary: string;
  analyzedBy: string | null;
}

export interface AnimatedLabConversionOutput {
  blob: Blob;
  modelId: string;
  modelName: string;
  deviceUsed: string;
  encoderUsed: string;
  elapsedMs: number;
  framesGenerated: number;
  durationSeconds: number;
  notes: string[];
  previewToken?: string | null;
  previewUrl?: string | null;
  promptUsed?: string | null;
}

export interface AnimateCapabilities {
  rendererAvailable: boolean;
  rendererUnavailableReason: string | null;
  minSeconds: number;
  maxSeconds: number;
  maxImageBytes: number;
  motions: string[];
  looks: string[];
  formats: AnimateFormat[];
  proceduralThemes?: ProceduralThemePreset[];
  proceduralMinSeconds?: number;
  proceduralMaxSeconds?: number;
  engines?: EngineCapabilityInfo[];
}

/** The Animate Image & Procedural 3D Generator page (api/animate). */
@Injectable({ providedIn: 'root' })
export class AnimateService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  capabilities(): Observable<AnimateCapabilities> {
    return this.http.get<ApiResponse<AnimateCapabilities>>(`${this.base}/api/animate/capabilities`)
      .pipe(map((r) => r.data as AnimateCapabilities));
  }

  plan(description: string, useAi: boolean, format: AnimateFormat | null): Observable<AnimatePlanResult> {
    return this.http.post<ApiResponse<AnimatePlanResult>>(`${this.base}/api/animate/plan`, { description, useAi, format })
      .pipe(map((r) => r.data as AnimatePlanResult));
  }

  render(file: File, plan: AnimatePlan): Observable<Blob> {
    const form = new FormData();
    form.append('file', file, file.name);
    form.append('motion', plan.motion);
    form.append('intensity', String(plan.intensity));
    form.append('focusX', String(plan.focusX));
    form.append('focusY', String(plan.focusY));
    form.append('easing', plan.easing);
    form.append('look', plan.look);
    form.append('vignette', String(plan.vignette));
    form.append('grain', String(plan.grain));
    form.append('cinemaBars', String(plan.cinemaBars));
    form.append('durationSeconds', String(plan.durationSeconds));
    form.append('format', plan.format);
    return this.http.post(`${this.base}/api/animate/render`, form, { responseType: 'blob' });
  }

  generateProceduralVideo(request: ProceduralVideoGenerationRequest): Observable<Blob> {
    return this.http.post(`${this.base}/api/animate/generate-video`, request, { responseType: 'blob' });
  }

  generateProceduralRenderJob(request: ProceduralVideoGenerationRequest): Observable<ProceduralVideoResponse> {
    return this.http.post<ApiResponse<ProceduralVideoResponse>>(
      `${this.base}/api/animate/generate-render-job`,
      request
    ).pipe(map((r) => r.data as ProceduralVideoResponse));
  }

  getDeviceAndModels(refresh = false): Observable<DeviceAndModelsResponse> {
    const suffix = refresh ? '?refresh=true' : '';
    return this.http.get<ApiResponse<DeviceAndModelsResponse>>(
      `${this.base}/api/animate/device-and-models${suffix}`
    ).pipe(map((r) => r.data as DeviceAndModelsResponse));
  }

  convertVideoToAnimated(form: FormData, fallbackModelId: string): Observable<AnimatedLabConversionOutput> {
    return this.http.post(`${this.base}/api/animate/video-to-animated`, form, {
      responseType: 'blob',
      observe: 'response',
    }).pipe(map((res) => this.extractConversionOutput(res, fallbackModelId)));
  }

  convertImageToAnimated(form: FormData, fallbackModelId: string): Observable<AnimatedLabConversionOutput> {
    return this.http.post(`${this.base}/api/animate/image-to-animated`, form, {
      responseType: 'blob',
      observe: 'response',
    }).pipe(map((res) => this.extractConversionOutput(res, fallbackModelId)));
  }

  extract3DScenes(form: FormData): Observable<Extract3DScenesResponse> {
    return this.http.post<ApiResponse<Extract3DScenesResponse>>(
      `${this.base}/api/animate/3d-extract`,
      form
    ).pipe(map((r) => r.data as Extract3DScenesResponse));
  }

  analyze3DScene(form: FormData): Observable<Scene3DBlueprint> {
    return this.http.post<ApiResponse<Scene3DBlueprint>>(
      `${this.base}/api/animate/3d-analyze`,
      form
    ).pipe(map((r) => r.data as Scene3DBlueprint));
  }

  convertTo3DScene(form: FormData, fallbackModelId: string): Observable<AnimatedLabConversionOutput> {
    return this.http.post(`${this.base}/api/animate/convert-to-3d`, form, {
      responseType: 'blob',
      observe: 'response',
    }).pipe(map((res) => this.extractConversionOutput(res, fallbackModelId)));
  }

  private extractConversionOutput(res: HttpResponse<Blob>, fallbackModelId: string): AnimatedLabConversionOutput {
    const headers = res.headers;
    const notesRaw = headers.get('X-Conversion-Notes') ?? '';
    const previewToken = headers.get('X-Preview-Token');
    return {
      blob: res.body as Blob,
      modelId: headers.get('X-Model-Id') ?? fallbackModelId,
      modelName: headers.get('X-Model-Name') ?? fallbackModelId,
      deviceUsed: headers.get('X-Device-Used') ?? 'Local Server',
      encoderUsed: headers.get('X-Encoder') ?? 'libx264',
      elapsedMs: Number(headers.get('X-Elapsed-Ms') ?? 0) || 0,
      framesGenerated: Number(headers.get('X-Frames-Generated') ?? 0) || 0,
      durationSeconds: Number(headers.get('X-Video-Duration') ?? 0) || 0,
      notes: notesRaw ? notesRaw.split(' | ').map((s) => s.trim()).filter(Boolean) : [],
      previewToken,
      previewUrl: previewToken ? `${this.base}/api/animate/3d-preview/${previewToken}` : null,
      promptUsed: headers.get('X-Prompt-Used'),
    };
  }
}
