import { HttpClient, HttpEventType, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, catchError, filter, of, tap } from 'rxjs';
import { silentHttpContext } from '../interceptors/loading.interceptor';

import { CharacterVoice } from '../../shared/voice/character-voice';
import { environment } from '../../../environments/environment';
import {
  AdminAccess, AdminApiKeys, AdminApiKeyTest, AdminAuditEntry, AdminHealth, AdminJob, AdminProviderBody, AdminProviders,
  AdminProviderTest, AdminUsage, AiCapabilities, ApiResponse, Asset, AssetSearchOptions, AssetSearchResult, BundleApplyBody,
  VoiceoverBody, VoiceoverVoices, MyVoice, VoiceScriptDictation, VoiceScriptPolish, MediaTranscript,
  BundleImportResult, BundlePreview, Character, CharacterBody, AutoShortsBody, AutoShortsPreview, AutoShortsResult, ClipMergeBody, ClipOrder,
  ClipStudio, CreateAdminApiKeyBody, CreateProjectBody, CreateSubProjectBody, SetParentBody,
  CreateSceneBody, DialogueBody, IngestCapabilities, IngestResult, IngestSummary,
  PlacementBody, Project, RenderJob, ExportTimelineFormat, RendererStatus, Scene, SceneAudioBody, SceneDetail, SceneTimeline,
  SceneGenerationResult, ScriptDetail, ScriptSummary, UpdateAdminApiKeyBody, UpdateProjectBody, UpdateSceneBody,
  WatermarkBody, OutroBody, HubConfig, BrandChannel, BrandChannelSyncResult, ChannelCastMember, DEFAULT_BRAND_CHANNEL, StorageSummary, StorageDetail,
  ProjectEdit, CreateEditBody, UpdateEditBody, SaveEditDraftBody,
} from '../models/api.models';
import {
  AdminAccessControl,
  AdminYouTubeChannelItem,
  PurgeGuestProjectsResponse,
  UpdateAccessControlRequest,
  UserScopesOverview,
} from '../models/auth.models';
import { MediaTicketService } from './media-ticket.service';

/** What the hub reads from the hub-config endpoint (and from the static fallback). */
type HubConfigBody = Pick<HubConfig, 'presets' | 'templates' | 'quickStarts'>;

/**
 * Typed wrapper over the API.
 *
 * Every endpoint returns the same envelope, so unwrapping happens in one place and
 * components never deal with `{ success, data }`.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
    public getHubConfig() {
    return this.http.get<ApiResponse<HubConfigBody>>(`${this.base}/api/system/hub-config`).pipe(
      // The endpoint always answers with its data; the static fallback below covers a failed call.
      map(r => r.data as HubConfigBody),
      catchError(() => {
        console.warn('Could not fetch HubConfig from backend. Using static fallbacks.');
        return of({
          presets: [
            { label: '9:16 Shorts', width: 1080, height: 1920 },
            { label: '16:9 Landscape', width: 1920, height: 1080 },
            { label: '1:1 Square', width: 1080, height: 1080 },
            { label: '4:5 Social', width: 1080, height: 1350 }
          ],
          templates: [
            { id: 'Talking Head', name: 'Subtitled Talking Head', wireframeClass: 'talking-head', tags: ['Viral', 'Caption-Ready'] },
            { id: 'Cinematic Intro', name: 'Cinematic Intro', wireframeClass: 'cinematic', tags: ['Motion', 'Epic'] },
            { id: 'Split Screen', name: 'Split Screen (Duo)', wireframeClass: 'split-screen', tags: ['Reaction', 'Podcast'] }
          ],
          quickStarts: [
            { id: 'captions', icon: '💬', label: 'Auto-Captions', tooltip: 'Start with Auto-Captions' },
            { id: 'text2video', icon: '✨', label: 'Text-to-Video', tooltip: 'Start with AI Video Prompt' },
            { id: 'screenrec', icon: '⏺️', label: 'Screen Record', tooltip: 'Start Screen Recording' }
          ]
        });
      })
    );
  }

  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;
  private readonly media = inject(MediaTicketService);

  // --- system
  /** How full the media store is, measured on the server against the configured quota. */
  storageSummary(): Observable<StorageSummary> {
    return this.unwrap(this.http.get<ApiResponse<StorageSummary>>(`${this.base}/api/system/storage`));
  }

  rendererStatus(): Observable<RendererStatus> {
    return this.unwrap(this.http.get<ApiResponse<RendererStatus>>(`${this.base}/api/system/renderer`));
  }

  /** Whether to offer an admin link at all, rather than one that leads to a refusal. */
  adminAccess(): Observable<AdminAccess> {
    return this.unwrap(
      this.http.get<ApiResponse<AdminAccess>>(`${this.base}/api/system/admin-access`));
  }

  /** Tails the server's rolling daily log files. */
  serverLogs(params?: { file?: string; lines?: number; level?: string; search?: string }): Observable<import('../models/api.models').ServerLogsResponse> {
    const query: Record<string, string> = {};
    if (params?.file) query['file'] = params.file;
    if (params?.lines) query['lines'] = String(params.lines);
    if (params?.level && params.level !== 'ALL') query['level'] = params.level;
    if (params?.search) query['search'] = params.search;
    return this.unwrap(
      this.http.get<ApiResponse<import('../models/api.models').ServerLogsResponse>>(
        `${this.base}/api/system/logs`, { params: query }));
  }

  ingestCapabilities(): Observable<IngestCapabilities> {
    return this.unwrap(
      this.http.get<ApiResponse<IngestCapabilities>>(`${this.base}/api/ingest/capabilities`));
  }

  // Branding is per brand channel (one per YouTube channel). `channel` omitted or null means
  // the built-in default channel; an unknown id also reads as the default.

  getGlobalBranding(channel?: string | null): Observable<WatermarkBody | null> {
    return this.unwrap(
      this.http.get<ApiResponse<WatermarkBody | null>>(`${this.base}/api/system/branding${channelQuery(channel)}`));
  }

  /** Always carries a query string, so callers add cache-busters with `&`. */
  globalLogoUrl(channel?: string | null): string {
    return this.media.sign(`${this.base}/api/system/branding/logo${channelQuery(channel, true)}`);
  }

  getGlobalOutro(channel?: string | null): Observable<OutroBody | null> {
    return this.unwrap(
      this.http.get<ApiResponse<OutroBody | null>>(`${this.base}/api/system/branding/outro${channelQuery(channel)}`));
  }

  /** A channel's support-card QR image. Always carries a query string, so callers add cache-busters with `&`. */
  globalOutroQrUrl(channel?: string | null): string {
    return this.media.sign(`${this.base}/api/system/branding/outro/qr${channelQuery(channel, true)}`);
  }

  /** Always carries a query string, so callers add cache-busters with `&`. */
  globalOutroMediaUrl(channel?: string | null): string {
    return this.media.sign(`${this.base}/api/system/branding/outro/media${channelQuery(channel, true)}`);
  }

  /** Every brand channel, the default first. Readable by any signed-in user. */
  listBrandChannels(): Observable<BrandChannel[]> {
    return this.unwrap(
      this.http.get<ApiResponse<BrandChannel[]>>(`${this.base}/api/system/branding/channels`));
  }

  // --- projects
  listProjects(): Observable<Project[]> {
    return this.unwrap(this.http.get<ApiResponse<Project[]>>(`${this.base}/api/projects`));
  }

  getProject(projectId: string): Observable<Project> {
    return this.unwrap(
      this.http.get<ApiResponse<Project>>(`${this.base}/api/projects/${projectId}`));
  }

  createProject(body: CreateProjectBody): Observable<Project> {
    return this.unwrap(this.http.post<ApiResponse<Project>>(`${this.base}/api/projects`, body));
  }

  createSubProject(parentId: string, body: CreateSubProjectBody): Observable<Project> {
    return this.unwrap(this.http.post<ApiResponse<Project>>(`${this.base}/api/projects/${parentId}/subprojects`, body));
  }

  /** Puts an existing project under another (or back to top level), with its files shared, copied or kept apart. */
  setProjectParent(projectId: string, body: SetParentBody): Observable<Project> {
    return this.unwrap(this.http.put<ApiResponse<Project>>(`${this.base}/api/projects/${projectId}/parent`, body));
  }

  duplicateProject(projectId: string, name?: string): Observable<Project> {
    return this.unwrap(
      this.http.post<ApiResponse<Project>>(`${this.base}/api/projects/${projectId}/duplicate`, name ? { name } : {}));
  }

  updateProject(projectId: string, body: UpdateProjectBody): Observable<Project> {
    return this.unwrap(
      this.http.put<ApiResponse<Project>>(`${this.base}/api/projects/${projectId}`, body));
  }

  deleteProject(projectId: string): Observable<unknown> {
    return this.unwrap(
      this.http.delete<ApiResponse<unknown>>(`${this.base}/api/projects/${projectId}`));
  }

  // --- assets
  listAssets(projectId: string): Observable<Asset[]> {
    return this.unwrap(
      this.http.get<ApiResponse<Asset[]>>(`${this.base}/api/projects/${projectId}/assets`));
  }

  // --- Folders ---
  getFolders(projectId: string): Observable<import('../models/api.models').AssetFolder[]> {
    return this.unwrap(this.http.get<ApiResponse<import('../models/api.models').AssetFolder[]>>(`${this.base}/api/projects/${projectId}/folders`));
  }

  createFolder(projectId: string, name: string): Observable<import('../models/api.models').AssetFolder> {
    return this.unwrap(this.http.post<ApiResponse<import('../models/api.models').AssetFolder>>(`${this.base}/api/projects/${projectId}/folders`, { name }));
  }

  updateFolder(projectId: string, folderId: string, name: string): Observable<import('../models/api.models').AssetFolder> {
    return this.unwrap(this.http.put<ApiResponse<import('../models/api.models').AssetFolder>>(`${this.base}/api/projects/${projectId}/folders/${folderId}`, { name }));
  }

  deleteFolder(projectId: string, folderId: string): Observable<unknown> {
    return this.unwrap(this.http.delete<ApiResponse<unknown>>(`${this.base}/api/projects/${projectId}/folders/${folderId}`));
  }

  reorderAssets(projectId: string, assetIds: string[]): Observable<unknown> {
    return this.unwrap(this.http.put<ApiResponse<unknown>>(`${this.base}/api/projects/${projectId}/assets/reorder`, { assetIds }));
  }

  moveAssetToFolder(projectId: string, assetId: string, folderId: string | null): Observable<Asset> {
    return this.unwrap(this.http.put<ApiResponse<Asset>>(`${this.base}/api/projects/${projectId}/assets/${assetId}/folder`, { folderId }));
  }

  /** `onProgress` (0-100) is told how much of the file has been sent, for a progress bar. */
  uploadAsset(
    projectId: string, file: File, folderId?: string | null, onProgress?: (percent: number) => void,
  ): Observable<Asset> {
    const form = new FormData();
    form.append('file', file, file.name);
    if (folderId) {
      form.append('folderId', folderId);
    }
    const url = `${this.base}/api/projects/${projectId}/assets`;
    if (!onProgress) {
      return this.unwrap(this.http.post<ApiResponse<Asset>>(url, form));
    }
    return this.http.post<ApiResponse<Asset>>(url, form, { reportProgress: true, observe: 'events' }).pipe(
      tap((event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      }),
      filter((event): event is HttpResponse<ApiResponse<Asset>> => event.type === HttpEventType.Response),
      map((event) => event.body?.data as Asset),
    );
  }

  deleteAsset(assetId: string): Observable<unknown> {
    return this.unwrap(
      this.http.delete<ApiResponse<unknown>>(`${this.base}/api/assets/${assetId}`));
  }

  /** Direct URL to the stored bytes, for an <img> or an <audio> element. */
  assetUrl(assetId: string): string {
    return this.media.sign(`${this.base}/api/assets/${assetId}/content`);
  }

  /** Direct URL to the fast lightweight thumbnail image (320px JPEG for videos). */
  assetThumbnailUrl(assetId: string, version = 2): string {
    return this.media.sign(`${this.base}/api/assets/${encodeURIComponent(assetId)}/thumbnail?v=${version}`);
  }

  // --- studio voice
  /** Whether this server can make studio voices (its ffmpeg has rubberband). */
  studioVoiceAvailable(): Observable<{ available: boolean; aiAvailable?: boolean }> {
    return this.unwrap(this.http.get<ApiResponse<{ available: boolean; aiAvailable?: boolean }>>(`${this.base}/api/voices/studio`));
  }

  /**
   * Re-voices a recording at studio quality: `timeline` says which voice speaks from when
   * (seconds into the recording, starting at 0; null is your own voice). The answer is the
   * same recording, picture untouched, with the new voice. Nothing is kept on the server.
   */
  studioVoice(recording: Blob, timeline: StudioVoiceSegment[]): Observable<Blob> {
    const form = new FormData();
    const extension = recording.type.includes('mp4') ? 'mp4' : 'webm';
    form.append('file', recording, `take.${extension}`);
    form.append('timeline', JSON.stringify(timeline));
    return this.http.post(`${this.base}/api/voices/studio`, form, { responseType: 'blob' });
  }

  // --- voiceover
  /** Whether the server's speech engine is on, and the voices it offers. */
  /** The voices of `engine`, or of the default engine when none is named. */
  voiceoverVoices(engine?: string): Observable<VoiceoverVoices> {
    const params = engine ? { engine } : undefined;
    return this.unwrap(this.http.get<ApiResponse<VoiceoverVoices>>(`${this.base}/api/voiceover/voices`, { params }));
  }

  /** Speaks one script line and returns the audio without saving it, to hear before applying. */
  previewVoiceover(projectId: string, body: VoiceoverBody): Observable<Blob> {
    return this.http.post(`${this.base}/api/projects/${projectId}/voiceover/preview`, body, { responseType: 'blob' });
  }

  /** Speaks one line with no project (the live 2D movie demo); nothing is saved. */
  speakLine(body: VoiceoverBody): Observable<Blob> {
    return this.http.post(`${this.base}/api/voiceover/speak`, body, { responseType: 'blob' });
  }

  /** Speaks one script line and stores it as an audio asset in the project's library. */
  generateVoiceover(projectId: string, body: VoiceoverBody): Observable<Asset> {
    return this.unwrap(
      this.http.post<ApiResponse<Asset>>(`${this.base}/api/projects/${projectId}/voiceover`, body));
  }

  /** Lists the signed-in user's own consented voices (local and Google-replicated). */
  listMyVoices(): Observable<MyVoice[]> {
    return this.unwrap(this.http.get<ApiResponse<MyVoice[]>>(`${this.base}/api/voiceover/my-voices`));
  }

  /** Adds one of the user's own voices from a consented sample (a file or a recording). */
  addMyVoice(sample: Blob, fileName: string, name: string, baseVoiceId: string): Observable<MyVoice> {
    const form = new FormData();
    form.append('file', sample, fileName);
    form.append('name', name);
    form.append('baseVoiceId', baseVoiceId);
    form.append('consent', 'true');
    return this.unwrap(this.http.post<ApiResponse<MyVoice>>(`${this.base}/api/voiceover/my-voices`, form));
  }

  /** Deletes the voice, its sample, and every line converted into it. */
  deleteMyVoice(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/voiceover/my-voices/${encodeURIComponent(id)}`);
  }

  /**
   * Sends the voice to Google so Gemini TTS can speak in it: its sample plus `consent`, a recording of the owner
   * reading Google's consent statement. Google keeps the voice in the studio's Google project for a year.
   */
  sendMyVoiceToGoogle(id: string, consent: Blob, fileName: string): Observable<MyVoice> {
    const form = new FormData();
    form.append('file', consent, fileName);
    form.append('consent', 'true');
    return this.unwrap(this.http.post<ApiResponse<MyVoice>>(
      `${this.base}/api/voiceover/my-voices/${encodeURIComponent(id)}/google`, form));
  }

  /** Deletes the voice's copy at Google; the voice itself stays. */
  removeMyVoiceFromGoogle(id: string): Observable<MyVoice> {
    return this.unwrap(this.http.delete<ApiResponse<MyVoice>>(
      `${this.base}/api/voiceover/my-voices/${encodeURIComponent(id)}/google`));
  }

  /** What was said in a dictated script (16 kHz mono WAV), one line per spoken phrase. */
  dictateVoiceScript(projectId: string, wav: Blob, language: 'en' | 'hi' | null): Observable<VoiceScriptDictation> {
    const form = new FormData();
    form.append('file', wav, 'dictation.wav');
    if (language) form.append('language', language);
    return this.unwrap(this.http.post<ApiResponse<VoiceScriptDictation>>(
      `${this.base}/api/projects/${projectId}/voiceover/dictate`, form));
  }

  /**
   * What is said in an audio or video asset, line by line. `language` null lets the recognizer
   * detect it; `save` also keeps the transcript in the library as a .srt subtitle.
   */
  transcribeAsset(projectId: string, assetId: string, language: string | null, save: boolean): Observable<MediaTranscript> {
    return this.unwrap(this.http.post<ApiResponse<MediaTranscript>>(
      `${this.base}/api/projects/${projectId}/assets/${encodeURIComponent(assetId)}/transcript`,
      { language, save }));
  }

  /** Saves sound the computer was playing (a WebM/MP4 take from a shared tab or screen) to the library as an MP3. */
  recordSystemAudio(projectId: string, take: Blob, name: string, folderId?: string | null): Observable<Asset> {
    const form = new FormData();
    form.append('file', take, take.type.includes('mp4') ? 'system-audio.mp4' : 'system-audio.webm');
    if (name.trim()) form.append('name', name.trim());
    if (folderId) form.append('folderId', folderId);
    return this.unwrap(this.http.post<ApiResponse<Asset>>(
      `${this.base}/api/projects/${projectId}/assets/system-audio`, form));
  }

  /** Cleans a narration take the user recorded (WAV) and saves it to the library as a voiceover line. */
  recordNarration(projectId: string, wav: Blob, name: string): Observable<Asset> {
    const form = new FormData();
    form.append('file', wav, 'narration.wav');
    if (name.trim()) form.append('name', name.trim());
    return this.unwrap(this.http.post<ApiResponse<Asset>>(
      `${this.base}/api/projects/${projectId}/voiceover/narration`, form));
  }

  /** The script rewritten by the AI text model so it reads aloud well; nothing is saved. */
  polishVoiceScript(projectId: string, script: string, fresh: boolean): Observable<VoiceScriptPolish> {
    return this.unwrap(this.http.post<ApiResponse<VoiceScriptPolish>>(
      `${this.base}/api/projects/${projectId}/voiceover/polish`, { script, fresh }));
  }

  // --- characters
  listCharacters(projectId: string): Observable<Character[]> {
    return this.unwrap(
      this.http.get<ApiResponse<Character[]>>(`${this.base}/api/projects/${projectId}/characters`));
  }

  createCharacter(projectId: string, body: CharacterBody): Observable<Character> {
    return this.unwrap(
      this.http.post<ApiResponse<Character>>(
        `${this.base}/api/projects/${projectId}/characters`, body));
  }

  updateCharacter(characterId: string, body: CharacterBody): Observable<Character> {
    return this.unwrap(
      this.http.put<ApiResponse<Character>>(`${this.base}/api/characters/${characterId}`, body));
  }

  deleteCharacter(characterId: string): Observable<number> {
    return this.unwrap(
      this.http.delete<ApiResponse<number>>(`${this.base}/api/characters/${characterId}`));
  }

  // --- ingest
  ingest(projectId: string, body: unknown): Observable<IngestResult> {
    return this.unwrap(
      this.http.post<ApiResponse<IngestResult>>(
        `${this.base}/api/projects/${projectId}/ingests`, body));
  }

  /** Past imports, newest first - including the ones that failed. */
  listIngests(projectId: string): Observable<IngestSummary[]> {
    return this.unwrap(
      this.http.get<ApiResponse<IngestSummary[]>>(`${this.base}/api/projects/${projectId}/ingests`));
  }

  listScripts(projectId: string): Observable<ScriptSummary[]> {
    return this.unwrap(
      this.http.get<ApiResponse<ScriptSummary[]>>(`${this.base}/api/projects/${projectId}/scripts`));
  }

  getScript(scriptId: string): Observable<ScriptDetail> {
    return this.unwrap(
      this.http.get<ApiResponse<ScriptDetail>>(`${this.base}/api/scripts/${scriptId}`));
  }

  generateScenes(scriptId: string): Observable<SceneGenerationResult> {
    return this.unwrap(
      this.http.post<ApiResponse<SceneGenerationResult>>(
        `${this.base}/api/scripts/${scriptId}/generate-scenes`, {}));
  }

  // --- scenes
  listScenes(projectId: string): Observable<Scene[]> {
    return this.unwrap(
      this.http.get<ApiResponse<Scene[]>>(`${this.base}/api/projects/${projectId}/scenes`));
  }

  /** The scenes laid end to end as the render plays them, with the music - what the Video editor builds lanes from. */
  sceneTimeline(projectId: string): Observable<SceneTimeline> {
    return this.unwrap(
      this.http.get<ApiResponse<SceneTimeline>>(`${this.base}/api/projects/${projectId}/scenes/timeline`));
  }

  /** Direct link to a .srt built from the project's dialogue, timed as it renders. */
  subtitlesUrl(projectId: string): string {
    return this.media.sign(`${this.base}/api/projects/${projectId}/subtitles.srt`);
  }

  getScene(sceneId: string): Observable<SceneDetail> {
    return this.unwrap(
      this.http.get<ApiResponse<SceneDetail>>(`${this.base}/api/scenes/${sceneId}`));
  }

  createScene(projectId: string, body: CreateSceneBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.post<ApiResponse<SceneDetail>>(
        `${this.base}/api/projects/${projectId}/scenes`, body));
  }

  updateScene(sceneId: string, body: UpdateSceneBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.put<ApiResponse<SceneDetail>>(`${this.base}/api/scenes/${sceneId}`, body));
  }

  deleteScene(sceneId: string): Observable<unknown> {
    return this.unwrap(
      this.http.delete<ApiResponse<unknown>>(`${this.base}/api/scenes/${sceneId}`));
  }

  duplicateScene(sceneId: string): Observable<SceneDetail> {
    return this.unwrap(
      this.http.post<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/duplicate`, {}));
  }

  reorderScenes(projectId: string, sceneIds: string[]): Observable<Scene[]> {
    return this.unwrap(
      this.http.put<ApiResponse<Scene[]>>(
        `${this.base}/api/projects/${projectId}/scenes/order`, { sceneIds }));
  }

  setSceneBackground(sceneId: string, assetId: string): Observable<SceneDetail> {
    return this.unwrap(
      this.http.put<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/background`, { assetId }));
  }

  setAllBackgrounds(projectId: string, assetId: string): Observable<number> {
    return this.unwrap(
      this.http.put<ApiResponse<number>>(
        `${this.base}/api/projects/${projectId}/scenes/background`, { assetId }));
  }

  setSceneAudio(sceneId: string, body: SceneAudioBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.put<ApiResponse<SceneDetail>>(`${this.base}/api/scenes/${sceneId}/audio`, body));
  }

  setAllAudio(projectId: string, assetId: string): Observable<number> {
    return this.unwrap(
      this.http.put<ApiResponse<number>>(
        `${this.base}/api/projects/${projectId}/scenes/audio`, { assetId }));
  }

  setAllSceneStyles(projectId: string, body: import('../models/api.models').BatchSceneStyleBody): Observable<number> {
    return this.unwrap(
      this.http.put<ApiResponse<number>>(
        `${this.base}/api/projects/${projectId}/scenes/style`, body));
  }

  addDialogue(sceneId: string, body: DialogueBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.post<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/dialogue`, body));
  }

  updateDialogue(sceneId: string, index: number, body: DialogueBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.put<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/dialogue/${index}`, body));
  }

  removeDialogue(sceneId: string, index: number): Observable<SceneDetail> {
    return this.unwrap(
      this.http.delete<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/dialogue/${index}`));
  }

  upsertPlacement(sceneId: string, body: PlacementBody): Observable<SceneDetail> {
    return this.unwrap(
      this.http.put<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/characters`, body));
  }

  removePlacement(sceneId: string, characterId: string): Observable<SceneDetail> {
    return this.unwrap(
      this.http.delete<ApiResponse<SceneDetail>>(
        `${this.base}/api/scenes/${sceneId}/characters/${characterId}`));
  }

  // --- rendering
  render(projectId: string): Observable<RenderJob> {
    return this.unwrap(
      this.http.post<ApiResponse<RenderJob>>(`${this.base}/api/projects/${projectId}/render`, {}));
  }

  listJobs(projectId: string): Observable<RenderJob[]> {
    return this.unwrap(
      this.http.get<ApiResponse<RenderJob[]>>(
        `${this.base}/api/projects/${projectId}/render-jobs`));
  }

  job(jobId: string, options?: { silent?: boolean }): Observable<RenderJob> {
    const context = options?.silent ? silentHttpContext() : undefined;
    return this.unwrap(
      this.http.get<ApiResponse<RenderJob>>(`${this.base}/api/render-jobs/${jobId}`, { context }));
  }

  bulkCancelJobs(jobIds: string[]): Observable<{ done: string[]; skipped: string[] }> {
    return this.unwrap(
      this.http.post<ApiResponse<{ done: string[]; skipped: string[] }>>(
        `${this.base}/api/render-jobs/bulk-cancel`, { jobIds }));
  }

  bulkDeleteJobs(jobIds: string[]): Observable<{ done: string[]; skipped: string[] }> {
    return this.unwrap(
      this.http.post<ApiResponse<{ done: string[]; skipped: string[] }>>(
        `${this.base}/api/render-jobs/bulk-delete`, { jobIds }));
  }

  cancelJob(jobId: string): Observable<unknown> {
    return this.unwrap(
      this.http.post<ApiResponse<unknown>>(`${this.base}/api/render-jobs/${jobId}/cancel`, {}));
  }

  /** Renames a finished render; the name also becomes its download filename. */
  renameJob(jobId: string, name: string): Observable<RenderJob> {
    return this.unwrap(
      this.http.patch<ApiResponse<RenderJob>>(`${this.base}/api/render-jobs/${encodeURIComponent(jobId)}`, { name }));
  }

  previewUrl(jobId: string): string {
    return this.media.sign(`${this.base}/api/render-jobs/${jobId}/preview`);
  }

  downloadUrl(jobId: string): string {
    return this.media.sign(`${this.base}/api/render-jobs/${jobId}/download`);
  }

  /** Where each clip, sound and overlay sits in the finished export. */
  timelineUrl(jobId: string, format: ExportTimelineFormat): string {
    return this.media.sign(`${this.base}/api/render-jobs/${encodeURIComponent(jobId)}/timeline?format=${format}`);
  }

  /** The same timeline as text, for copying straight to the clipboard. */
  timelineText(jobId: string, format: ExportTimelineFormat): Observable<string> {
    return this.http.get(this.timelineUrl(jobId, format), { responseType: 'text' });
  }

  // --- clips: several finished clips joined into one downloadable file

  /** The clips, what can mark or score them, and what this server's renderer can do. */
  clipStudio(projectId: string): Observable<ClipStudio> {
    return this.unwrap(
      this.http.get<ApiResponse<ClipStudio>>(`${this.base}/api/projects/${projectId}/clips`));
  }

  /**
   * Reads a written running order against the current selection.
   *
   * A read, not a write: pasting, seeing what matched, fixing a line and pasting again
   * costs nothing and changes nothing until the result is applied.
   */
  clipOrder(projectId: string, assetIds: string[], text: string): Observable<ClipOrder> {
    return this.unwrap(this.http.post<ApiResponse<ClipOrder>>(
      `${this.base}/api/projects/${projectId}/clips/order`, { assetIds, text }));
  }

  /** Saves the complete running order, so it survives reloads and another browser session. */
  saveClipOrder(projectId: string, assetIds: string[]): Observable<unknown> {
    return this.unwrap(this.http.put<ApiResponse<unknown>>(
      `${this.base}/api/projects/${projectId}/clips/order`, { assetIds }));
  }

  /** Saves the complete studio timeline, overlays, audio cues and state to the project database. */
  saveStudioDraft(projectId: string, draftJson: string): Observable<unknown> {
    return this.unwrap(this.http.put<ApiResponse<unknown>>(
      `${this.base}/api/projects/${projectId}/clips/draft`, { draftJson }));
  }

  // --- cuts (videos / Shorts) of a project

  listEdits(projectId: string): Observable<ProjectEdit[]> {
    return this.unwrap(this.http.get<ApiResponse<ProjectEdit[]>>(
      `${this.base}/api/projects/${projectId}/edits`));
  }

  /** One cut with its timeline document. */
  getEdit(projectId: string, editId: string): Observable<ProjectEdit> {
    return this.unwrap(this.http.get<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}`));
  }

  createEdit(projectId: string, body: CreateEditBody): Observable<ProjectEdit> {
    return this.unwrap(this.http.post<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits`, body));
  }

  updateEdit(projectId: string, editId: string, body: UpdateEditBody): Observable<ProjectEdit> {
    return this.unwrap(this.http.patch<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}`, body));
  }

  saveEditDraft(projectId: string, editId: string, body: SaveEditDraftBody): Observable<ProjectEdit> {
    return this.unwrap(this.http.put<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}/draft`, body));
  }

  /**
   * Copies files of another of the user's projects into this one, so a timeline brought
   * over from there can be previewed and rendered here. Answers source id -> id here; ids
   * that could not be copied are missing from it.
   */
  copyAssetsFromProject(projectId: string, sourceProjectId: string, assetIds: string[]): Observable<Record<string, string>> {
    return this.unwrap(this.http.post<ApiResponse<{ mapping: Record<string, string> }>>(
      `${this.base}/api/projects/${projectId}/assets/copy`, { sourceProjectId, assetIds }))
      .pipe(map((r) => r.mapping ?? {}));
  }

  /**
   * Searches the user's other projects for files to reuse here - this project's channel by
   * default, or every project with `scope: 'all'` (same channel still ranked first).
   * Bring hits over with {@link copyAssetsFromProject}.
   */
  searchReusableAssets(
    projectId: string, options: AssetSearchOptions = {},
  ): Observable<AssetSearchResult> {
    const params: Record<string, string> = {};
    if (options.q) params['q'] = options.q;
    if (options.scope) params['scope'] = options.scope;
    if (options.channel) params['channel'] = options.channel;
    if (options.project) params['project'] = options.project;
    if (options.kind) params['kind'] = options.kind;
    if (options.sort && options.sort !== 'relevance') params['sort'] = options.sort;
    if (options.offset) params['offset'] = String(options.offset);
    if (options.limit) params['limit'] = String(options.limit);
    return this.unwrap(this.http.get<ApiResponse<AssetSearchResult>>(
      `${this.base}/api/projects/${encodeURIComponent(projectId)}/assets/search`, { params }));
  }

  /** Links a queued export to the video it was made from, so the list can say it was exported. */
  recordEditExport(projectId: string, editId: string, jobId: string): Observable<ProjectEdit> {
    return this.unwrap(this.http.post<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}/exports`, { jobId }));
  }

  /** Marks a video as uploaded to YouTube outside the app (or clears that mark). */
  markEditUploaded(projectId: string, editId: string, uploaded: boolean, youTubeUrl?: string | null): Observable<ProjectEdit> {
    return this.unwrap(this.http.put<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}/uploaded`,
      { uploaded, youTubeUrl: youTubeUrl || null }));
  }

  duplicateEdit(projectId: string, editId: string): Observable<ProjectEdit> {
    return this.unwrap(this.http.post<ApiResponse<ProjectEdit>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}/duplicate`, {}));
  }

  deleteEdit(projectId: string, editId: string): Observable<unknown> {
    return this.unwrap(this.http.delete<ApiResponse<unknown>>(
      `${this.base}/api/projects/${projectId}/edits/${encodeURIComponent(editId)}`));
  }

  /** Queues the stitch. Polled and downloaded through the same job endpoints as a render. */
  mergeClips(projectId: string, body: ClipMergeBody): Observable<RenderJob> {
    return this.unwrap(this.http.post<ApiResponse<RenderJob>>(
      `${this.base}/api/projects/${projectId}/clips/merge`, body));
  }

  /** Bulk delete, because a bulk import is routinely followed by a bulk mistake. */
  /** Plans and queues a batch of shorts; one render job per short, all sharing a batch id. */
  autoShorts(projectId: string, body: AutoShortsBody): Observable<AutoShortsResult> {
    return this.unwrap(this.http.post<ApiResponse<AutoShortsResult>>(
      `${this.base}/api/projects/${projectId}/clips/auto-shorts`, body));
  }

  /** What a batch with these settings would come out as; nothing is queued. */
  autoShortsPreview(projectId: string, body: AutoShortsBody): Observable<AutoShortsPreview> {
    return this.unwrap(this.http.post<ApiResponse<AutoShortsPreview>>(
      `${this.base}/api/projects/${projectId}/clips/auto-shorts/preview`, body));
  }

  deleteClips(projectId: string, assetIds: string[]): Observable<number> {
    return this.unwrap(this.http.post<ApiResponse<number>>(
      `${this.base}/api/projects/${projectId}/clips/delete`, { assetIds }));
  }

  // --- bundle: the no-AI path. One .zip carrying sheets, images and audio.

  /** Direct links, because a download is a navigation rather than a fetch. */
  bundleTemplateUrl(): string {
    return this.media.sign(`${this.base}/api/templates/bundle`);
  }

  aiPromptPackUrl(): string {
    return this.media.sign(`${this.base}/api/templates/ai-prompts`);
  }

  previewBundle(projectId: string, file: File): Observable<BundlePreview> {
    const form = new FormData();
    form.append('file', file, file.name);

    return this.unwrap(this.http.post<ApiResponse<BundlePreview>>(
      `${this.base}/api/projects/${projectId}/bundle/preview`, form));
  }

  applyBundle(projectId: string, body: BundleApplyBody): Observable<BundleImportResult> {
    return this.unwrap(this.http.post<ApiResponse<BundleImportResult>>(
      `${this.base}/api/projects/${projectId}/bundle/apply`, body));
  }

  /** The whole project as one zip: sheets plus every picture and sound they refer to. */
  bundleExportUrl(projectId: string, includeMedia = true): string {
    return this.media.sign(`${this.base}/api/projects/${projectId}/bundle?includeMedia=${includeMedia}`);
  }

  // --- AI status, available to any signed-in user

  aiCapabilities(): Observable<AiCapabilities> {
    return this.unwrap(
      this.http.get<ApiResponse<AiCapabilities>>(`${this.base}/api/ai/capabilities`));
  }

  // --- running the server. Everything below is behind the admin policy; a browser that is
  // not admitted gets 403 with the standard envelope, which the interceptor turns into a
  // message rather than a blank screen.

  private readonly admin = `${this.base}/api/admin`;

  adminAccessControl(): Observable<AdminAccessControl> {
    return this.unwrap(this.http.get<ApiResponse<AdminAccessControl>>(`${this.admin}/access-control`));
  }

  updateAdminAccessControl(body: UpdateAccessControlRequest): Observable<AdminAccessControl> {
    return this.unwrap(this.http.put<ApiResponse<AdminAccessControl>>(`${this.admin}/access-control`, body));
  }

  adminAllYouTubeChannels(): Observable<AdminYouTubeChannelItem[]> {
    return this.unwrap(this.http.get<ApiResponse<AdminYouTubeChannelItem[]>>(`${this.admin}/channels`));
  }

  adminUserScopes(): Observable<UserScopesOverview> {
    return this.unwrap(this.http.get<ApiResponse<UserScopesOverview>>(`${this.admin}/user-scopes`));
  }

  purgeGuestProjects(daysInactive = 7): Observable<PurgeGuestProjectsResponse> {
    return this.unwrap(this.http.post<ApiResponse<PurgeGuestProjectsResponse>>(`${this.admin}/user-scopes/purge-guests`, { daysInactive }));
  }

  adminStorage(refresh = false): Observable<StorageDetail> {
    return this.unwrap(this.http.get<ApiResponse<StorageDetail>>(
      `${this.admin}/storage${refresh ? '?refresh=true' : ''}`));
  }

  updateStorageQuota(quotaGb: number | null): Observable<StorageDetail> {
    return this.unwrap(this.http.put<ApiResponse<StorageDetail>>(`${this.admin}/storage`, { quotaGb }));
  }

  adminProviders(): Observable<AdminProviders> {
    return this.unwrap(this.http.get<ApiResponse<AdminProviders>>(`${this.admin}/providers`));
  }

  /** Forces a live refresh of dynamic provider models (for one provider, or all dynamic providers). */
  refreshAdminProviderModels(providerId?: string): Observable<AdminProviders> {
    const url = providerId
      ? `${this.admin}/providers/${encodeURIComponent(providerId)}/models/refresh`
      : `${this.admin}/models/refresh`;
    return this.unwrap(this.http.post<ApiResponse<AdminProviders>>(url, {}));
  }

  /**
   * Every write returns the whole provider list. One round trip, and the screen can never
   * drift from the server - which matters most for the key mask, where a stale view would
   * read as "the key did not save".
   */
  saveProvider(providerId: string, body: AdminProviderBody): Observable<AdminProviders> {
    return this.unwrap(this.http.put<ApiResponse<AdminProviders>>(
      `${this.admin}/providers/${providerId}`, body));
  }

  resetProvider(providerId: string): Observable<AdminProviders> {
    return this.unwrap(this.http.post<ApiResponse<AdminProviders>>(
      `${this.admin}/providers/${providerId}/reset`, {}));
  }

  setProviderKey(providerId: string, key: string): Observable<AdminProviders> {
    return this.unwrap(this.http.put<ApiResponse<AdminProviders>>(
      `${this.admin}/providers/${providerId}/key`, { key }));
  }

  deleteProviderKey(providerId: string): Observable<AdminProviders> {
    return this.unwrap(this.http.delete<ApiResponse<AdminProviders>>(
      `${this.admin}/providers/${providerId}/key`));
  }

  testProvider(providerId: string): Observable<AdminProviderTest> {
    return this.unwrap(this.http.post<ApiResponse<AdminProviderTest>>(
      `${this.admin}/providers/${providerId}/test`, {}));
  }

  saveChain(capability: string, providerIds: string[]): Observable<AdminProviders> {
    return this.unwrap(this.http.put<ApiResponse<AdminProviders>>(
      `${this.admin}/chains/${capability}`, { providerIds }));
  }

  adminApiKeys(): Observable<AdminApiKeys> {
    return this.unwrap(this.http.get<ApiResponse<AdminApiKeys>>(`${this.admin}/api-keys`));
  }

  createAdminApiKey(body: CreateAdminApiKeyBody): Observable<AdminApiKeys> {
    return this.unwrap(this.http.post<ApiResponse<AdminApiKeys>>(`${this.admin}/api-keys`, body));
  }

  updateAdminApiKey(keyId: string, body: UpdateAdminApiKeyBody): Observable<AdminApiKeys> {
    return this.unwrap(this.http.put<ApiResponse<AdminApiKeys>>(`${this.admin}/api-keys/${encodeURIComponent(keyId)}`, body));
  }

  reorderAdminApiKeys(vendor: string, orderedKeyIds: string[]): Observable<AdminApiKeys> {
    return this.unwrap(this.http.put<ApiResponse<AdminApiKeys>>(
      `${this.admin}/api-keys/vendor/${encodeURIComponent(vendor)}/reorder`,
      { orderedKeyIds }));
  }

  testAdminApiKey(keyId: string): Observable<AdminApiKeyTest> {
    return this.unwrap(this.http.post<ApiResponse<AdminApiKeyTest>>(
      `${this.admin}/api-keys/${encodeURIComponent(keyId)}/test`, {}));
  }

  resetAdminApiKeyStatus(keyId: string): Observable<AdminApiKeys> {
    return this.unwrap(this.http.post<ApiResponse<AdminApiKeys>>(
      `${this.admin}/api-keys/${encodeURIComponent(keyId)}/reset-status`, {}));
  }

  deleteAdminApiKey(keyId: string): Observable<AdminApiKeys> {
    return this.unwrap(this.http.delete<ApiResponse<AdminApiKeys>>(
      `${this.admin}/api-keys/${encodeURIComponent(keyId)}`));
  }

  adminUsage(days = 14): Observable<AdminUsage> {
    return this.unwrap(
      this.http.get<ApiResponse<AdminUsage>>(`${this.admin}/usage?days=${days}`));
  }

  adminHealth(): Observable<AdminHealth> {
    return this.unwrap(this.http.get<ApiResponse<AdminHealth>>(`${this.admin}/health`));
  }

  adminJobs(limit = 40): Observable<AdminJob[]> {
    return this.unwrap(
      this.http.get<ApiResponse<AdminJob[]>>(`${this.admin}/jobs?limit=${limit}`));
  }

  cancelAdminJob(jobId: string): Observable<unknown> {
    return this.unwrap(
      this.http.post<ApiResponse<unknown>>(`${this.admin}/jobs/${jobId}/cancel`, {}));
  }

  retryAdminJob(jobId: string): Observable<unknown> {
    return this.unwrap(
      this.http.post<ApiResponse<unknown>>(`${this.admin}/jobs/${jobId}/retry`, {}));
  }

  adminAudit(limit = 50): Observable<AdminAuditEntry[]> {
    return this.unwrap(
      this.http.get<ApiResponse<AdminAuditEntry[]>>(`${this.admin}/audit?limit=${limit}`));
  }

  createBrandChannel(name: string, copyFromChannelId?: string | null): Observable<BrandChannel[]> {
    return this.unwrap(this.http.post<ApiResponse<BrandChannel[]>>(
      `${this.admin}/branding/channels`, { name, copyFromChannelId: copyFromChannelId ?? null }));
  }

  renameBrandChannel(channelId: string, name: string): Observable<BrandChannel[]> {
    return this.unwrap(this.http.put<ApiResponse<BrandChannel[]>>(
      `${this.admin}/branding/channels/${encodeURIComponent(channelId)}`, { name }));
  }

  /**
   * Makes a channel the default. The two swap places; projects and stream keys stay with the
   * look they had, so no existing video changes.
   */
  /** Replaces a channel's fixed cast (Creative Vault characters, main character marked). Admin only. */
  updateBrandChannelCast(channelId: string, members: ChannelCastMember[]): Observable<BrandChannel[]> {
    return this.unwrap(this.http.put<ApiResponse<BrandChannel[]>>(
      `${this.admin}/branding/channels/${encodeURIComponent(channelId)}/cast`, { members }));
  }

  makeDefaultBrandChannel(channelId: string): Observable<BrandChannel[]> {
    return this.unwrap(this.http.post<ApiResponse<BrandChannel[]>>(
      `${this.admin}/branding/channels/${encodeURIComponent(channelId)}/make-default`, {}));
  }

  /**
   * `moveProjectsTo`: where the channel's projects go; omitted, they go to the default.
   * Deleting the default requires it: that channel becomes the new default.
   */
  deleteBrandChannel(channelId: string, moveProjectsTo?: string | null): Observable<BrandChannel[]> {
    const move = moveProjectsTo ? `?moveProjectsTo=${encodeURIComponent(moveProjectsTo)}` : '';
    return this.unwrap(this.http.delete<ApiResponse<BrandChannel[]>>(
      `${this.admin}/branding/channels/${encodeURIComponent(channelId)}${move}`));
  }

  /**
   * Re-reads the admin's connected YouTube channels, renames the brand channels publishing
   * to them, and adds one for any connected YouTube channel that has none yet.
   */
  syncBrandChannelsFromYouTube(): Observable<BrandChannelSyncResult> {
    return this.unwrap(this.http.post<ApiResponse<BrandChannelSyncResult>>(`${this.admin}/branding/channels/sync-youtube`, {}));
  }

  /** Makes the channel's YouTube profile picture its watermark logo. */
  useYouTubePictureAsLogo(channel?: string | null): Observable<WatermarkBody | null> {
    return this.unwrap(this.http.post<ApiResponse<WatermarkBody | null>>(
      `${this.admin}/branding/logo/from-youtube${channelQuery(channel)}`, {}));
  }

  /** Projects per channel id; projects with no (or a vanished) channel count under the default. */
  brandChannelUsage(): Observable<Record<string, number>> {
    return this.unwrap(this.http.get<ApiResponse<Record<string, number>>>(`${this.admin}/branding/channels/usage`));
  }

  updateGlobalBranding(body: WatermarkBody, channel?: string | null): Observable<WatermarkBody | null> {
    return this.unwrap(
      this.http.put<ApiResponse<WatermarkBody | null>>(`${this.admin}/branding${channelQuery(channel)}`, body));
  }

  uploadGlobalLogo(file: File, channel?: string | null): Observable<WatermarkBody | null> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.unwrap(
      this.http.post<ApiResponse<WatermarkBody | null>>(`${this.admin}/branding/logo${channelQuery(channel)}`, form));
  }

  updateGlobalOutro(body: OutroBody, channel?: string | null): Observable<OutroBody | null> {
    return this.unwrap(
      this.http.put<ApiResponse<OutroBody | null>>(`${this.admin}/branding/outro${channelQuery(channel)}`, body));
  }

  uploadGlobalOutro(file: File, channel?: string | null): Observable<OutroBody | null> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.unwrap(
      this.http.post<ApiResponse<OutroBody | null>>(`${this.admin}/branding/outro/upload${channelQuery(channel)}`, form));
  }

  /** Uploads the end card's QR code; the outro switches to a Card. */
  uploadGlobalOutroQr(file: File, channel?: string | null): Observable<OutroBody | null> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.unwrap(
      this.http.post<ApiResponse<OutroBody | null>>(`${this.admin}/branding/outro/qr${channelQuery(channel)}`, form));
  }

  /**
   * Renders the outro AS GIVEN (saved or not) to an MP4, for previewing and for
   * downloading to attach to videos uploaded before the card existed.
   */
  previewGlobalOutro(body: OutroBody, format: 'landscape' | 'vertical' | 'square'): Observable<Blob> {
    return this.http.post(`${this.admin}/branding/outro/preview?format=${format}`, body, { responseType: 'blob' });
  }

  /**
   * The end card this project's export would finish with (its own outro, else the studio's),
   * rendered at the project's canvas unless `format` says otherwise. Pass `body` to preview
   * unsaved project settings.
   */
  previewProjectOutro(
    projectId: string, body: OutroBody | null = null, format?: 'landscape' | 'vertical' | 'square',
  ): Observable<Blob> {
    const query = format ? `?format=${format}` : '';
    return this.http.post(
      `${this.base}/api/projects/${encodeURIComponent(projectId)}/outro/preview${query}`, body, { responseType: 'blob' });
  }

  /** Global (studio-wide) assets such as the QR code are readable by any signed-in user. */
  assetContentUrl(assetId: string): string {
    return this.media.sign(`${this.base}/api/assets/${encodeURIComponent(assetId)}/content`);
  }

  /** The asset's bytes, fetched through HttpClient so it can be edited on a canvas. */
  assetContent(assetId: string): Observable<Blob> {
    return this.http.get(this.assetContentUrl(assetId), { responseType: 'blob' });
  }

  private unwrap<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    return source.pipe(map((response) => response.data as T));
  }
  saveDebugScreenshot(base64Image: string, viewName: string): Observable<unknown> {
    return this.unwrap(this.http.post<ApiResponse<unknown>>(`${this.base}/api/debug/screenshot`, { base64Image, viewName }));
  }

}

/** `?channel=<id>` for a named brand channel; for the default, nothing (or `?channel=default` when a query is required). */
function channelQuery(channel?: string | null, alwaysQuery = false): string {
  if (channel && channel !== DEFAULT_BRAND_CHANNEL) return `?channel=${encodeURIComponent(channel)}`;
  return alwaysQuery ? `?channel=${DEFAULT_BRAND_CHANNEL}` : '';
}

/** One voice switch for a studio voice: from `startSeconds`, speak as `voice` (null: your own). */
export interface StudioVoiceSegment {
  startSeconds: number;
  voice: (CharacterVoice & { enabled: true }) | null;
}
