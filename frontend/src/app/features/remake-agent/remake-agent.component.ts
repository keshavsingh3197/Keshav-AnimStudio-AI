import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  CreateRemakeJobRequest,
  RemakeAgentConfig,
  RemakeAgentService,
  RemakeDeliveryJob,
  RemakeDeliveryPublishMode,
  RemakeDeliverySourceMode,
  RemakeDeliveryStatus,
  RemakeMediaKind,
  isRemakeJobTerminal,
} from '../../core/services/remake-agent.service';
import { YouTubeChannel } from '../../core/models/youtube.models';
import { LocaleService } from '../../core/services/locale.service';
import { storyDate, storyLabel, storyLookup, storyText } from '../../core/i18n/story.i18n';

interface CategoryOption {
  id: string;
  label: string;
}

@Component({
  selector: 'app-remake-agent',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './remake-agent.component.html',
  styleUrl: './remake-agent.component.css',
})
export class RemakeAgentComponent implements OnInit, OnDestroy {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  /** A fixed English label that comes from data, shown in the UI language. */
  protected tl(english: string): string {
    return storyLabel(english, this.i18n.locale());
  }

  /** A date in the UI language (Intl, hi-IN / en-IN). */
  protected fmtDate(value: string | number | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string {
    return storyDate(value, this.i18n.locale(), options);
  }

  private readonly agent = inject(RemakeAgentService);

  readonly loading = signal(true);
  readonly busyAction = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly toastMessage = signal<string | null>(null);

  readonly config = signal<RemakeAgentConfig | null>(null);
  readonly jobs = signal<RemakeDeliveryJob[]>([]);
  readonly selectedJobId = signal<string | null>(null);
  readonly showCliHelper = signal(false);
  readonly showLogs = signal(true);
  readonly showBlueprint = signal(false);
  readonly promptPackAspect = signal<'16:9' | '9:16'>('16:9');

  // New Job Launchpad Form State
  sourceMode: RemakeDeliverySourceMode = 'YouTubeUrl';
  sourceYouTubeUrl = '';
  customContentPrompt = '';
  styleNotes = '';
  targetChannelId = '';
  brandLabel = '';
  language = 'hi';
  voiceId = 'Orus';
  categoryId = '27';
  bgmPresetId = 'neon-cyber';
  generateFullVideo = true;
  generateShort = true;
  generateThumbnail = true;
  generateCommunityPack = true;
  publishMode: RemakeDeliveryPublishMode = 'ReviewFirst';
  fullScheduleLocal = '';
  shortScheduleLocal = '';
  pendingBackdropFile: File | null = null;
  pendingBackdropPreviewUrl = signal<string | null>(null);

  // Selected Job Editable SEO Draft (dirty-guarded against 4s polling!)
  draftDirty = false;
  draftJobId = '';
  draftTitle = '';
  draftDescription = '';
  draftTagsCsv = '';
  draftPinnedComment = '';
  draftShortTitle = '';
  draftShortDescription = '';
  draftCommunityPostText = '';
  draftCommunityPollLines = '';
  draftPublishMode: RemakeDeliveryPublishMode = 'SchedulePeakSeo';
  draftFullScheduleLocal = '';
  draftShortScheduleLocal = '';
  publishIncludeFull = true;
  publishIncludeShort = true;

  readonly categories = computed<CategoryOption[]>(() => [
    { id: '27', label: this.t('studio.remakeAgent.education') },
    { id: '28', label: this.t('studio.remakeAgent.science_tech') },
    { id: '26', label: this.t('studio.remakeAgent.howto_style') },
    { id: '22', label: this.t('studio.remakeAgent.people_blogs') },
    { id: '24', label: this.t('studio.remakeAgent.entertainment') },
    { id: '25', label: this.t('studio.remakeAgent.news_politics') },
  ]);

  readonly selectedJob = computed(() => {
    const id = this.selectedJobId();
    const list = this.jobs();
    if (!list.length) return null;
    return list.find((j) => j.id === id) ?? list[0];
  });

  readonly selectedChannel = computed<YouTubeChannel | null>(() => {
    const channels = this.config()?.channels ?? [];
    return channels.find((c) => c.channelId === this.targetChannelId) ?? null;
  });

  readonly activeJobsCount = computed(
    () => this.jobs().filter((j) => !isRemakeJobTerminal(j.status)).length,
  );

  readonly draftTagsLength = computed(() => {
    const cleaned = this.parseTagsCsv(this.draftTagsCsv);
    return cleaned.join(',').length;
  });

  readonly cliCommandPreview = computed(() => {
    const ch = this.selectedChannel()?.channelTitle || 'KeshavSinghWorld';
    const urlPart =
      this.sourceMode === 'CustomContent'
        ? `-Content "${(this.customContentPrompt || 'Your topic or script here').slice(0, 80).replace(/"/g, "'")}"`
        : `-Url "${this.sourceYouTubeUrl.trim() || 'https://youtu.be/VIDEO_ID'}"`;
    return `.\\scripts\\run-remake-agent.ps1 ${urlPart} -Channel "${ch}" -PublishMode ${this.publishMode} -Watch`;
  });

  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    void this.loadInitial();
  }

  ngOnDestroy(): void {
    this.stopPolling();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.revokePendingPreview();
  }

  async loadInitial(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      const [cfg, list] = await Promise.all([
        firstValueFrom(this.agent.getConfig()),
        firstValueFrom(this.agent.listJobs(40)),
      ]);
      this.config.set(cfg);
      this.jobs.set(list);

      if (!this.targetChannelId && cfg.channels.length > 0) {
        const healthy = cfg.channels.find((c) => !c.needsReconnect) ?? cfg.channels[0];
        this.targetChannelId = healthy.channelId;
      }
      if (!this.fullScheduleLocal && cfg.suggestedFullScheduleUtc) {
        this.fullScheduleLocal = this.utcIsoToLocalInput(cfg.suggestedFullScheduleUtc);
      }
      if (!this.shortScheduleLocal && cfg.suggestedShortScheduleUtc) {
        this.shortScheduleLocal = this.utcIsoToLocalInput(cfg.suggestedShortScheduleUtc);
      }
      if (cfg.voices.length && !cfg.voices.includes(this.voiceId)) {
        this.voiceId = cfg.voices[0];
      }
      if (cfg.bgmPresets.length && !cfg.bgmPresets.includes(this.bgmPresetId)) {
        this.bgmPresetId = cfg.bgmPresets[0];
      }

      if (list.length > 0) {
        const currentId = this.selectedJobId();
        const chosen = list.find((j) => j.id === currentId) ?? list[0];
        this.selectJob(chosen, true);
      }

      this.syncPolling();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async refreshJobs(silent = false): Promise<void> {
    try {
      const list = await firstValueFrom(this.agent.listJobs(40, silent));
      this.jobs.set(list);
      const current = this.selectedJob();
      if (current && (!this.draftDirty || this.draftJobId !== current.id)) {
        this.hydrateDraft(current);
      }
      this.syncPolling();
    } catch (err) {
      if (!silent) this.errorMessage.set(this.formatError(err));
    }
  }

  selectJob(job: RemakeDeliveryJob, forceHydrate = false): void {
    const changed = this.selectedJobId() !== job.id;
    this.selectedJobId.set(job.id);
    if (changed || forceHydrate || !this.draftDirty) {
      this.hydrateDraft(job);
    }
  }

  onSourceModeChange(mode: RemakeDeliverySourceMode): void {
    this.sourceMode = mode;
  }

  onPendingBackdropSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.revokePendingPreview();
    this.pendingBackdropFile = file;
    if (file) {
      this.pendingBackdropPreviewUrl.set(URL.createObjectURL(file));
    }
  }

  clearPendingBackdrop(): void {
    this.revokePendingPreview();
    this.pendingBackdropFile = null;
  }

  async launchJob(): Promise<void> {
    this.errorMessage.set(null);

    if (!this.targetChannelId) {
      this.errorMessage.set(this.t('studio.remakeAgent.select_a_connected_youtube_channel_as'));
      return;
    }

    const useUrl = this.sourceMode !== 'CustomContent';
    const useCustom = this.sourceMode !== 'YouTubeUrl';
    const urlVal = useUrl ? this.sourceYouTubeUrl.trim() : '';
    const contentVal = useCustom ? this.customContentPrompt.trim() : '';

    if (useUrl && !urlVal && !contentVal) {
      this.errorMessage.set(this.t('studio.remakeAgent.paste_a_youtube_video_link_watch'));
      return;
    }
    if (!urlVal && !contentVal) {
      this.errorMessage.set(this.t('studio.remakeAgent.provide_either_a_youtube_url_or'));
      return;
    }

    this.busyAction.set('launch');
    try {
      const req: CreateRemakeJobRequest = {
        sourceYouTubeUrl: urlVal || null,
        customContentPrompt: contentVal || null,
        styleNotes: this.styleNotes.trim() || null,
        targetChannelId: this.targetChannelId,
        language: this.language,
        voiceId: this.voiceId,
        categoryId: this.categoryId,
        bgmPresetId: this.bgmPresetId,
        brandLabel: this.brandLabel.trim() || null,
        generateFullVideo: this.generateFullVideo,
        generateShort: this.generateShort,
        generateThumbnail: this.generateThumbnail,
        generateCommunityPack: this.generateCommunityPack,
        publishMode: this.publishMode,
        fullScheduledAtUtc: this.localInputToUtcIso(this.fullScheduleLocal),
        shortScheduledAtUtc: this.localInputToUtcIso(this.shortScheduleLocal),
      };

      let created = await firstValueFrom(this.agent.createJob(req));

      if (this.pendingBackdropFile) {
        try {
          created = await firstValueFrom(this.agent.uploadBackdrop(created.id, this.pendingBackdropFile));
        } catch (uploadErr) {
          this.showToast(this.t('studio.remakeAgent.job_created_but_custom_backdrop_upload', [this.formatError(uploadErr)]));
        }
        this.clearPendingBackdrop();
      }

      this.jobs.update((list) => [created, ...list.filter((j) => j.id !== created.id)]);
      this.selectJob(created, true);
      this.sourceYouTubeUrl = '';
      this.customContentPrompt = '';
      this.showToast(this.t('studio.remakeAgent.delivery_agent_launched_for', [created.targetChannelTitle]));
      this.syncPolling();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async saveDraft(): Promise<void> {
    const job = this.selectedJob();
    if (!job) return;
    this.busyAction.set('save-draft');
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(
        this.agent.updateDraft(job.id, {
          title: this.draftTitle.trim(),
          description: this.draftDescription,
          tags: this.parseTagsCsv(this.draftTagsCsv),
          pinnedComment: this.draftPinnedComment,
          shortTitle: this.draftShortTitle.trim(),
          shortDescription: this.draftShortDescription,
          communityPostText: this.draftCommunityPostText,
          communityPollOptions: this.draftCommunityPollLines
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 5),
          publishMode: this.draftPublishMode,
          fullScheduledAtUtc: this.localInputToUtcIso(this.draftFullScheduleLocal),
          shortScheduledAtUtc: this.localInputToUtcIso(this.draftShortScheduleLocal),
        }),
      );
      this.replaceJob(updated);
      this.hydrateDraft(updated);
      this.showToast(this.t('studio.remakeAgent.seo_delivery_draft_saved'));
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async uploadJobBackdrop(event: Event): Promise<void> {
    const job = this.selectedJob();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!job || !file) return;

    this.busyAction.set('upload-backdrop');
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(this.agent.uploadBackdrop(job.id, file));
      this.replaceJob(updated);
      this.showToast(this.t('studio.remakeAgent.custom_google_flow_backdrop_attached_click'));
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async publishSelectedJob(modeOverride?: RemakeDeliveryPublishMode): Promise<void> {
    const job = this.selectedJob();
    if (!job) return;

    const effectiveMode = modeOverride ?? this.draftPublishMode;
    const modeLabel = effectiveMode === 'PublishNow' ? 'publish PUBLIC immediately' : 'upload & schedule';
    if (!confirm(this.t('studio.remakeAgent.confirm_to', [modeLabel, job.targetChannelTitle]))) return;

    if (this.draftDirty) {
      await this.saveDraft();
      if (this.errorMessage()) return;
    }

    this.busyAction.set('publish');
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(
        this.agent.publish(job.id, {
          publishMode: effectiveMode,
          fullScheduledAtUtc:
            effectiveMode === 'PublishNow' ? null : this.localInputToUtcIso(this.draftFullScheduleLocal),
          shortScheduledAtUtc:
            effectiveMode === 'PublishNow' ? null : this.localInputToUtcIso(this.draftShortScheduleLocal),
          publishFull: this.publishIncludeFull,
          publishShort: this.publishIncludeShort,
        }),
      );
      this.replaceJob(updated);
      this.hydrateDraft(updated);
      this.showToast(
        updated.status === 'Scheduled'
          ? this.t('studio.remakeAgent.uploaded_scheduled_on', [updated.targetChannelTitle])
          : this.t('studio.remakeAgent.published_live_on', [updated.targetChannelTitle]),
      );
      this.syncPolling();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async retrySelectedJob(): Promise<void> {
    const job = this.selectedJob();
    if (!job) return;
    this.busyAction.set('retry');
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(this.agent.retry(job.id));
      this.replaceJob(updated);
      this.hydrateDraft(updated);
      this.showToast(this.t('studio.remakeAgent.job_re_queued_for_local_rendering'));
      this.syncPolling();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async cancelSelectedJob(): Promise<void> {
    const job = this.selectedJob();
    if (!job) return;
    this.busyAction.set('cancel');
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(this.agent.cancel(job.id));
      this.replaceJob(updated);
      this.showToast(this.t('studio.remakeAgent.job_cancelled'));
      this.syncPolling();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  async deleteSelectedJob(): Promise<void> {
    const job = this.selectedJob();
    if (!job) return;
    if (!confirm(this.t('studio.remakeAgent.delete_job_and_its_local_rendered', [job.title || job.sourceTitle || job.id]))) return;

    this.busyAction.set('delete');
    this.errorMessage.set(null);
    try {
      await firstValueFrom(this.agent.deleteJob(job.id));
      this.jobs.update((list) => list.filter((j) => j.id !== job.id));
      const next = this.jobs()[0] ?? null;
      this.selectedJobId.set(next?.id ?? null);
      if (next) this.hydrateDraft(next);
      this.showToast(this.t('studio.remakeAgent.delivery_job_deleted'));
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    } finally {
      this.busyAction.set(null);
    }
  }

  mediaUrl(job: RemakeDeliveryJob, kind: RemakeMediaKind): string {
    return this.agent.mediaUrl(job.id, kind, job.updatedAtUtc);
  }

  studioPostsUrl(job: RemakeDeliveryJob): string {
    return `https://studio.youtube.com/channel/${encodeURIComponent(job.targetChannelId)}/content/posts`;
  }

  async copyText(text: string, label: string): Promise<void> {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(this.t('studio.remakeAgent.copied_to_clipboard', [label]));
    } catch {
      this.errorMessage.set(this.t('studio.remakeAgent.could_not_access_clipboard_select_and'));
    }
  }

  async copyCommunityPollPack(): Promise<void> {
    const options = this.draftCommunityPollLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const body = [
      this.draftCommunityPostText.trim(),
      options.length ? '\nPoll Options:\n' + options.map((o, i) => `${i + 1}. ${o}`).join('\n') : '',
    ]
      .filter(Boolean)
      .join('\n');
    await this.copyText(body, this.t('studio.remakeAgent.community_poll_copy'));
  }

  statusTone(status: RemakeDeliveryStatus): 'ok' | 'warn' | 'err' | 'active' | 'muted' {
    switch (status) {
      case 'Scheduled':
      case 'Published':
        return 'ok';
      case 'ReadyForReview':
        return 'warn';
      case 'Failed':
        return 'err';
      case 'Cancelled':
        return 'muted';
      default:
        return 'active';
    }
  }

  statusLabel(status: RemakeDeliveryStatus): string {
    const map: Record<RemakeDeliveryStatus, string> = {
      Queued: 'Queued',
      ExtractingSource: 'Extracting Source',
      PlanningScript: 'Writing Original Script',
      GeneratingVisuals: 'Generating Art & Cards',
      SynthesizingAudio: 'Voiceover & BGM',
      RenderingFullVideo: 'Rendering 16:9 1080p',
      RenderingShort: 'Rendering 9:16 Short',
      ReadyForReview: 'Ready for Review',
      UploadingToYouTube: 'Uploading to YouTube',
      Scheduled: 'Scheduled',
      Published: 'Published Live',
      Failed: 'Failed',
      Cancelled: 'Cancelled',
    };
    return map[status] ?? status;
  }

  isTerminal(job: RemakeDeliveryJob): boolean {
    return isRemakeJobTerminal(job.status);
  }

  formatBytes(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '—';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  }

  formatDuration(sec?: number | null): string {
    if (!sec || sec <= 0) return '—';
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  private hydrateDraft(job: RemakeDeliveryJob): void {
    this.draftJobId = job.id;
    this.draftDirty = false;
    this.draftTitle = job.title || '';
    this.draftDescription = job.description || '';
    this.draftTagsCsv = (job.tags || []).join(', ');
    this.draftPinnedComment = job.pinnedComment || '';
    this.draftShortTitle = job.shortTitle || '';
    this.draftShortDescription = job.shortDescription || '';
    this.draftCommunityPostText = job.communityPack?.postText || '';
    this.draftCommunityPollLines = (job.communityPack?.pollOptions || []).join('\n');
    this.draftPublishMode = job.publishMode === 'PublishNow' ? 'PublishNow' : 'SchedulePeakSeo';
    this.draftFullScheduleLocal = this.utcIsoToLocalInput(
      job.fullScheduledAtUtc || this.config()?.suggestedFullScheduleUtc || '',
    );
    this.draftShortScheduleLocal = this.utcIsoToLocalInput(
      job.shortScheduledAtUtc || this.config()?.suggestedShortScheduleUtc || '',
    );
    this.publishIncludeFull = Boolean(job.fullVideoPath);
    this.publishIncludeShort = Boolean(job.shortVideoPath);
  }

  private replaceJob(updated: RemakeDeliveryJob): void {
    this.jobs.update((list) => list.map((j) => (j.id === updated.id ? updated : j)));
  }

  private syncPolling(): void {
    const hasActive = this.jobs().some((j) => !isRemakeJobTerminal(j.status));
    if (hasActive && !this.pollTimer) {
      this.pollTimer = setInterval(() => {
        void this.refreshJobs(true);
      }, 4000);
    } else if (!hasActive && this.pollTimer) {
      this.stopPolling();
    }
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  buildPromptPack(job: RemakeDeliveryJob): string {
    const aspect = this.promptPackAspect();
    const orientation = aspect === '9:16' ? 'Vertical 9:16' : 'Wide 16:9';
    const style =
      `${orientation} high-budget cinematic Indian mythological / storytelling digital painting, ` +
      `rich golden god rays and warm atmospheric lighting, painterly brushstrokes, ` +
      `zero text, zero captions, zero watermarks, zero borders.`;

    const lines: string[] = [
      `=== KESHAV VISUAL STORY STUDIO — EXTERNAL AI PROMPT PACK ===`,
      `Job: ${job.title || job.id}`,
      `Format: ${aspect} (${aspect === '9:16' ? '1080x1920 Shorts' : '1920x1080 YouTube Video'})`,
      `Compatible tools: Google Flow, Midjourney, ChatGPT, Gemini Web`,
      ``,
      `STYLE HEADER (included in every prompt below):`,
      style,
      ``,
      `--- THUMBNAIL BACKGROUND (thumbnail_bg.jpg) ---`,
      `${style} Peak-emotion hero composition for "${job.title || job.id}", clear focal subject on the right with clean dark atmospheric space on the left for bold headline text.`,
      ``,
    ];

    job.fullScenes.forEach((sc, idx) => {
      const n = idx + 1;
      lines.push(`--- SCENE ${n} (scene_${n}.jpg) — ${sc.title} ---`);
      lines.push(`Narration: ${sc.narration}`);
      lines.push(`Prompt: ${style} Depict: ${sc.title}. Context: ${sc.narration}`);
      lines.push(``);
    });

    return lines.join('\n');
  }

  copyPromptPack(job: RemakeDeliveryJob): void {
    this.copyText(this.buildPromptPack(job), `External AI Prompt Pack (${this.promptPackAspect()})`);
  }

  downloadPromptPack(job: RemakeDeliveryJob): void {
    const text = this.buildPromptPack(job);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompts_${job.id}_${this.promptPackAspect().replace(':', 'x')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Downloaded External AI Prompt Pack (${this.promptPackAspect()}).`);
  }

  private parseTagsCsv(csv: string): string[] {
    return csv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  private utcIsoToLocalInput(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private localInputToUtcIso(localValue: string): string | null {
    if (!localValue) return null;
    const d = new Date(localValue);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 5000);
  }

  private revokePendingPreview(): void {
    const prev = this.pendingBackdropPreviewUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.pendingBackdropPreviewUrl.set(null);
  }

  private formatError(err: unknown): string {
    if (err instanceof Error && err.message) return err.message;
    const anyErr = err as { error?: { message?: string; errors?: Array<{ message?: string }> }; message?: string };
    return (
      anyErr?.error?.errors?.[0]?.message ||
      anyErr?.error?.message ||
      anyErr?.message ||
      'Unexpected error communicating with Remake & Delivery Agent.'
    );
  }
}
