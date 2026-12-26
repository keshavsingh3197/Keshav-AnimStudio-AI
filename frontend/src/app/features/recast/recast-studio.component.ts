import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { AnimateFormat, AnimateService, ProceduralRenderEngine, ProceduralResolution } from '../../core/services/animate.service';
import { isRenderEngine } from '../../core/services/render-engines.service';
import { EnginePickerComponent } from '../../shared/engine-picker.component';
import { ApiService } from '../../core/services/api.service';
import { KitItem, KitService } from '../../core/services/kit.service';
import { ProjectStore } from '../../core/services/project-store';
import {
  MAX_RECAST_SPEAKERS, RecastComposeResult, RecastDraft, RecastLine, RecastScene, RecastService, RecastSource, RecastVocabulary,
} from '../../core/services/recast.service';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { effectLabel, toggleEffect } from './recast-effects';
import { toWebVtt, vttFileName } from './recast-vtt';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

/** Who plays one source speaker: a 3D Kit character (by id) or a typed name. */
interface CastPick {
  kitId: string;
  name: string;
  role: string;
  look: string;
}

const SOURCE_TEXT: Record<string, string> = {
  Single: 'Only one voice was found',
  Labels: 'Speakers named in the transcript',
  Markers: 'Speaker changes marked in the captions',
  Ai: 'Speakers sorted by AI',
  Guessed: 'Two voices guessed from questions and replies',
};

/**
 * "Video → our cast": imports a YouTube link (or uses any transcript already imported), finds its speakers, scenes,
 * shots, emotions and actions, lets the user hand each speaker to one of their own characters, and renders it in 3D.
 */
@Component({
  selector: 'app-recast-studio',
  imports: [FormsModule, RouterLink, EnginePickerComponent, UiEmptyStateComponent],
  templateUrl: './recast-studio.component.html',
  styleUrls: ['./recast-studio.component.css'],
})
export class RecastStudioComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly recast = inject(RecastService);
  private readonly kit = inject(KitService);
  private readonly api = inject(ApiService);
  private readonly animate = inject(AnimateService);
  readonly store = inject(ProjectStore);

  readonly sourceText = SOURCE_TEXT;
  readonly vocab = signal<RecastVocabulary | null>(null);
  readonly sources = signal<RecastSource[]>([]);
  readonly kitCast = signal<KitItem[]>([]);
  readonly error = signal<string | null>(null);
  readonly busy = signal<string | null>(null);

  // Step 1: the video.
  url = '';
  attest = false;
  basisCode = 'IOwnTheContent';
  readonly scriptId = signal('');
  readonly useAi = signal(true);

  // Step 2: the draft and the cast.
  readonly draft = signal<RecastDraft | null>(null);
  readonly cast = signal<Record<string, CastPick>>({});
  readonly include = signal<Set<number>>(new Set());
  readonly openScenes = signal<ReadonlySet<number>>(new Set([0]));
  readonly sceneSearch = signal('');
  /** Bumped after an in-place edit, so counts that read the draft recompute. */
  private readonly edits = signal(0);

  // Step 3: the script and the render.
  readonly composed = signal<RecastComposeResult | null>(null);
  format: AnimateFormat = 'landscape';
  resolution: ProceduralResolution = '720p';
  language = 'hi';
  includeSpeech = true;
  /** Opens on Godot: it is the engine that draws the 3D Kit characters a recast is cast with. */
  renderEngine: ProceduralRenderEngine = 'Godot3D';
  readonly rendered = signal<{ jobId: string | null; previewUrl: string | null; downloadUrl: string | null; summary: string; warning: string | null } | null>(null);

  readonly linesByScene = computed(() => {
    this.edits();
    const d = this.draft();
    if (!d) return [] as { scene: RecastScene; lines: RecastLine[] }[];
    return d.scenes.map((scene) => ({ scene, lines: d.lines.filter((l) => l.scene === scene.index) }));
  });

  readonly filteredScenes = computed(() => {
    this.edits();
    this.cast();
    const q = this.sceneSearch().trim().toLowerCase();
    const groups = this.linesByScene();
    if (!q) {
      return groups.map((g) => ({ scene: g.scene, lines: g.lines, totalLines: g.lines.length, matchingLineCount: 0 }));
    }
    const out: { scene: RecastScene; lines: RecastLine[]; totalLines: number; matchingLineCount: number }[] = [];
    for (const g of groups) {
      const sceneMeta = [
        `scene ${g.scene.index + 1}`,
        g.scene.setting,
        g.scene.time,
        g.scene.mood,
        ...(g.scene.effects ?? []),
      ].filter(Boolean).join(' ').toLowerCase();
      const sceneMatches = sceneMeta.includes(q);
      const matchingLines = g.lines.filter((l) => this.matchesLineQuery(l, q));
      if (sceneMatches || matchingLines.length > 0) {
        out.push({
          scene: g.scene,
          lines: matchingLines.length > 0 ? matchingLines : g.lines,
          totalLines: g.lines.length,
          matchingLineCount: matchingLines.length,
        });
      }
    }
    return out;
  });

  readonly allScenesExpanded = computed(() => {
    const groups = this.filteredScenes();
    if (groups.length === 0) return false;
    const open = this.openScenes();
    return groups.every((g) => open.has(g.scene.index));
  });

  isLineMatch(line: RecastLine): boolean {
    const q = this.sceneSearch().trim().toLowerCase();
    return q.length > 0 && this.matchesLineQuery(line, q);
  }

  private matchesLineQuery(line: RecastLine, q: string): boolean {
    const hay = [
      this.castName(line.speaker),
      this.speakerLabel(line.speaker),
      line.text,
      line.emotion,
      line.action,
      line.shot,
      line.sfx,
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }

  isSceneOpen(sceneIndex: number): boolean {
    if (this.sceneSearch().trim().length > 0) return true;
    return this.openScenes().has(sceneIndex);
  }

  toggleSceneOpen(sceneIndex: number): void {
    this.openScenes.update((set) => {
      const next = new Set(set);
      if (next.has(sceneIndex)) next.delete(sceneIndex);
      else next.add(sceneIndex);
      return next;
    });
  }

  expandAllScenes(): void {
    const all = new Set(this.filteredScenes().map((g) => g.scene.index));
    this.openScenes.set(all);
  }

  collapseAllScenes(): void {
    this.openScenes.set(new Set());
  }
  readonly includedLines = computed(() => {
    this.edits();
    const inc = this.include();
    return this.draft()?.lines.filter((l) => inc.has(l.scene)).length ?? 0;
  });
  readonly speakerKeys = computed(() => {
    this.edits();
    const d = this.draft();
    if (!d) return [] as string[];
    const keys = new Set([...d.speakers.map((s) => s.key), ...d.lines.map((l) => l.speaker)]);
    return [...keys].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  });

  constructor() {
    this.recast.vocabulary().subscribe({ next: (v) => this.vocab.set(v), error: () => this.error.set(liveT('studio.live.couldNotLoadRecastLists')) });
    let loadedFor: string | null = null;
    effect(() => {
      const pid = this.store.projectId();
      if (pid && pid !== loadedFor) {
        loadedFor = pid;
        untracked(() => this.loadProject(pid));
      }
    });
  }

  private loadProject(pid: string): void {
    this.draft.set(null);
    this.composed.set(null);
    this.rendered.set(null);
    this.recast.sources(pid).subscribe({
      next: (list) => {
        this.sources.set(list);
        if (!this.scriptId() && list.length) this.scriptId.set(list[0].scriptId);
      },
      error: () => this.error.set(liveT('studio.live.couldNotLoadProjectS')),
    });
    this.kit.list(pid).subscribe({
      next: (items) => this.kitCast.set(items.filter((i) => i.kind === 'Character')),
      error: () => this.kitCast.set([]),
    });
  }

  /** Imports a YouTube link's captions (with the rights confirmation), then analyses it. */
  async importUrl(): Promise<void> {
    const pid = this.store.projectId();
    if (!pid || !this.url.trim()) return;
    if (!this.attest) {
      this.error.set(liveT('studio.live.confirmYouHaveRightUse'));
      return;
    }
    await this.run(liveT('studio.live.importingVideoSCaptions'), async () => {
      const result = await firstValueFrom(this.api.ingest(pid, {
        source: 'YouTubeCaptions',
        url: this.url.trim(),
        rightsAttestation: { isOwnerOrLicensed: true, basisCode: this.basisCode, attestedByName: 'Local user' },
      }));
      if (!result.scriptId) throw new Error(liveT('studio.live.videoGaveNoTranscript'));
      this.sources.set(await firstValueFrom(this.recast.sources(pid)));
      this.scriptId.set(result.scriptId);
    });
    if (!this.error()) await this.analyze();
  }

  async analyze(): Promise<void> {
    const pid = this.store.projectId();
    const sid = this.scriptId();
    if (!pid || !sid) return;
    await this.run(this.useAi() ? liveT('studio.live.readingVideoAi') : liveT('studio.live.readingVideo'), async () => {
      const d = await firstValueFrom(this.recast.analyze(pid, sid, this.useAi()));
      this.draft.set(d);
      this.include.set(new Set(d.scenes.map((s) => s.index)));
      this.openScenes.set(new Set(d.scenes.length ? [d.scenes[0].index] : []));
      this.sceneSearch.set('');
      this.cast.set(this.defaultCast(d));
      this.composed.set(null);
      this.rendered.set(null);
    });
  }

  /** A kit character whose name matches the speaker's label plays them; otherwise kit characters are handed out by how much each speaker talks. */
  private defaultCast(d: RecastDraft): Record<string, CastPick> {
    const kit = this.kitCast();
    const used = new Set<string>();
    const picks: Record<string, CastPick> = {};
    const bySize = [...d.speakers].sort((a, b) => b.wordCount - a.wordCount);
    for (const s of bySize) {
      const match = kit.find((k) => !used.has(k.id) && [k.name, ...k.keywords].some((n) => n.toLowerCase() === s.label.toLowerCase()));
      if (match) { used.add(match.id); picks[s.key] = this.pickFromKit(match); }
    }
    for (const s of bySize) {
      if (picks[s.key]) continue;
      const next = kit.find((k) => !used.has(k.id));
      if (next) { used.add(next.id); picks[s.key] = this.pickFromKit(next); }
      else picks[s.key] = { kitId: '', name: s.label, role: '', look: '' };
    }
    return picks;
  }

  private pickFromKit(k: KitItem): CastPick {
    const roles = this.vocab()?.roles ?? [];
    return { kitId: k.id, name: k.name, role: k.role && roles.includes(k.role) ? k.role : '', look: '' };
  }

  pick(key: string): CastPick {
    return this.cast()[key] ?? { kitId: '', name: '', role: '', look: '' };
  }

  setKit(key: string, kitId: string): void {
    const k = this.kitCast().find((i) => i.id === kitId);
    const current = this.pick(key);
    const next = k ? this.pickFromKit(k) : { ...current, kitId: '' };
    this.cast.update((c) => ({ ...c, [key]: next }));
    this.composed.set(null);
  }

  setPick(key: string, field: 'name' | 'role' | 'look', value: string): void {
    this.cast.update((c) => ({ ...c, [key]: { ...this.pick(key), [field]: value } }));
    this.composed.set(null);
  }

  speakerLabel(key: string): string {
    return this.draft()?.speakers.find((s) => s.key === key)?.label ?? `Speaker ${key.slice(1)}`;
  }

  speakerCount(key: string): number {
    this.edits();
    return this.draft()?.lines.filter((l) => l.speaker === key).length ?? 0;
  }

  /**
   * Downloads the chosen scenes' lines as a WebVTT subtitle file, each line under the name its speaker is cast as.
   * Motion Copy reads it to make the characters speak on time over the same video.
   */
  downloadVtt(): void {
    const d = this.draft();
    if (!d) return;
    const inc = this.include();
    const vtt = toWebVtt(d.lines.filter((l) => inc.has(l.scene)), (key) => this.castName(key));
    const url = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = vttFileName(d.title);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  castName(key: string): string {
    const p = this.pick(key);
    return p.name.trim() || this.speakerLabel(key);
  }

  /** Adds another voice, for a line the analysis gave to the wrong person. */
  addSpeaker(): void {
    const d = this.draft();
    if (!d) return;
    const keys = this.speakerKeys();
    if (keys.length >= MAX_RECAST_SPEAKERS) return;
    let n = 1;
    while (keys.includes(`S${n}`)) n++;
    const key = `S${n}`;
    this.draft.set({ ...d, speakers: [...d.speakers, { key, label: `Speaker ${n}`, lineCount: 0, wordCount: 0, sample: null }] });
    this.cast.update((c) => ({ ...c, [key]: { kitId: '', name: `Speaker ${n}`, role: '', look: '' } }));
  }

  toggleScene(index: number, on: boolean): void {
    this.include.update((s) => {
      const next = new Set(s);
      if (on) next.add(index); else next.delete(index);
      return next;
    });
    this.composed.set(null);
  }

  edited(): void {
    this.edits.update((n) => n + 1);
    this.composed.set(null);
  }

  readonly effectLabel = effectLabel;
  readonly maxSpeakers = MAX_RECAST_SPEAKERS;

  hasEffect(scene: RecastScene, effect: string): boolean {
    return scene.effects?.includes(effect) ?? false;
  }

  /** Turns a scene effect on or off; a full scene says so instead of dropping one silently. */
  toggleSceneEffect(scene: RecastScene, effect: string): void {
    const result = toggleEffect(scene.effects, effect);
    if (!result.ok) {
      this.error.set(result.message);
      return;
    }
    scene.effects = result.effects;
    this.error.set(null);
    this.edited();
  }

  time(seconds: number): string {
    const s = Math.max(0, Math.round(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  async compose(): Promise<RecastComposeResult | null> {
    const pid = this.store.projectId();
    const d = this.draft();
    if (!pid || !d) return null;
    let result: RecastComposeResult | null = null;
    await this.run(liveT('studio.live.writing3dScript'), async () => {
      const cast = this.speakerKeys().map((key) => {
        const p = this.pick(key);
        return { speakerKey: key, name: p.name.trim() || this.speakerLabel(key), role: p.role || null, look: p.look.trim() || null };
      });
      result = await firstValueFrom(this.recast.compose(pid, {
        title: d.title,
        scenes: d.scenes,
        lines: d.lines,
        cast,
        includeScenes: [...this.include()],
      }));
      this.composed.set(result);
    });
    return result;
  }

  setRenderEngine(engine: string | null | undefined): void {
    this.renderEngine = isRenderEngine(engine) ? engine : 'Godot3D';
  }

  async render(): Promise<void> {
    const pid = this.store.projectId();
    const script = this.composed() ?? (await this.compose());
    if (!pid || !script) return;
    await this.run(liveT('studio.live.rendering3dCanTakeSeveral'), async () => {
      const res = await firstValueFrom(this.animate.generateProceduralRenderJob({
        title: script.title,
        script: script.script,
        projectId: pid,
        theme: 'Auto',
        format: this.format,
        resolution: this.resolution,
        durationSeconds: script.estimatedSeconds,
        includeCaptions: true,
        includeAmbientAudio: true,
        includeSpeech: this.includeSpeech,
        language: this.language,
        saveAsRenderJob: true,
        renderEngine: this.renderEngine,
        enableDynamicCamera: true,
        enableCharacterDialogue: true,
        followScriptExactly: true,
        topCategoryLabel: 'VIDEO RECAST',
      }));
      this.rendered.set({
        jobId: res.renderJobId,
        previewUrl: res.renderJobId ? this.api.previewUrl(res.renderJobId) : null,
        downloadUrl: res.renderJobId ? this.api.downloadUrl(res.renderJobId) : null,
        summary: res.summary,
        warning: res.speechWarning ?? null,
      });
    });
  }

  copyScript(): void {
    const s = this.composed()?.script;
    if (s) void navigator.clipboard?.writeText(s);
  }

  private async run(label: string, work: () => Promise<void>): Promise<void> {
    this.busy.set(label);
    this.error.set(null);
    try {
      await work();
    } catch (e: unknown) {
      this.error.set(e instanceof ApiFailure ? (e.hint ? `${e.message} ${e.hint}` : e.message)
        : e instanceof Error && e.message ? e.message : liveT('studio.live.didNotWorkPleaseTry'));
    } finally {
      this.busy.set(null);
    }
  }
}
