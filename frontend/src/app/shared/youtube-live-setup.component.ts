
import { Component, OnInit, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../core/interceptors/api-error.interceptor';
import { LiveStreamPresetYouTube } from '../core/models/live-stream.models';
import {
  YouTubeCategory, YouTubeChannel, YouTubeLiveBroadcast, YouTubeLiveKind, YouTubeLiveSetup, YouTubePrivacy, YouTubeSuggestEngine,
  MAX_RELATED_VIDEOS, parseYouTubeTags, relatedVideosBlock, youTubeTagsLength,
} from '../core/models/youtube.models';
import { YouTubePublishService } from '../core/services/youtube-publish.service';
import { toneLabel } from '../features/youtube/checkup-draft';

import { LocaleService } from '../core/services/locale.service';
/** The broadcast Go Live will stream to. */
export interface SelectedYouTubeBroadcast {
  channelId: string;
  channelTitle: string;
  broadcast: YouTubeLiveBroadcast;
}

/** Per-viewer conveniences only. */
interface Prefs {
  channelId?: string;
  tone?: string;
  language?: string;
  engine?: string;
}

const PREFS_KEY = 'animstudio.youtube.live';

/**
 * Fills `{date}` and `{time}` in a saved title or description with the moment the broadcast is
 * created, so a preset played every day still gives each broadcast its own title.
 */
export function expandBroadcastTokens(text: string, at = new Date()): string {
  return text
    .replace(/\{date\}/gi, at.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))
    .replace(/\{time\}/gi, at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
}

/**
 * Sets up a YouTube live stream from inside the app: describe the stream in a few words, let
 * the AI write the title, description and tags, then create the broadcast and its stream key
 * on a connected channel - or pick a broadcast made earlier. The key itself never reaches the
 * browser; Go Live names the broadcast and the server looks the key up on YouTube.
 *
 *   <app-youtube-live-setup kind="camera" (broadcastChange)="broadcast.set($event)" />
 */
@Component({
  selector: 'app-youtube-live-setup',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (loading()) {
      <p class="yl-muted">{{ locale.t('studio.liveSetup.loading') }}</p>
    } @else if (!configured()) {
      <p class="yl-err">{{ locale.t('studio.liveSetup.notConfigured') }}
        <code>YouTube:Publish:ClientId</code>, <code>ClientSecret</code>, <code>RedirectUri</code>.</p>
    } @else if (channels().length === 0) {
      <div class="yl-box">
        <p>{{ locale.t('studio.liveSetup.connectIntro') }}</p>
        <button type="button" (click)="connect()" [disabled]="busy()">▶ {{ locale.t('studio.liveSetup.connect') }}</button>
      </div>
    } @else {
      <div class="yl-row">
        <label class="yl-grow">{{ locale.t('studio.common.channel') }}
          <select [ngModel]="channelId()" (ngModelChange)="pickChannel($event)" [disabled]="!!selected() || disabled()">
            @for (c of channels(); track c.channelId) {
              <option [value]="c.channelId">{{ c.channelTitle }}{{ c.channelHandle ? ' (' + c.channelHandle + ')' : '' }}</option>
            }
          </select>
        </label>
      </div>

      @if (error(); as e) { <p class="yl-err" role="alert">{{ e }}</p> }

      @if (selectedChannel()?.needsReconnect || setup()?.canManageLive === false) {
        <div class="yl-box yl-warnbox">
          <p>{{ selectedChannel()?.needsReconnect
                ? locale.t('studio.liveSetup.expired')
                : locale.t('studio.liveSetup.noLivePermission') }}
            {{ locale.t('studio.liveSetup.reconnectOnce') }}</p>
          <button type="button" (click)="connect()" [disabled]="busy()">↻ {{ locale.t('studio.liveSetup.reconnect', '', { name: selectedChannel()?.channelTitle }) }}</button>
        </div>
      } @else if (selected(); as s) {
        <div class="yl-box yl-ready">
          <div>
            <strong>✅ {{ locale.t('studio.liveSetup.ready', '', { title: s.broadcast.title }) }}</strong>
            <p class="yl-muted">
              {{ locale.t('studio.liveSetup.readyDetail', '', { privacy: privacyLabel(s.broadcast.privacy), channel: s.channelTitle || selectedChannel()?.channelTitle }) }}
            </p>
            <p class="yl-links">
              <a [href]="s.broadcast.watchUrl" target="_blank" rel="noopener noreferrer">{{ locale.t('studio.liveSetup.watchPage') }} ↗</a>
              <a [href]="s.broadcast.studioUrl" target="_blank" rel="noopener noreferrer">YouTube Studio ↗</a>
            </p>
            <div class="yl-notify">
              <strong>{{ locale.t('studio.liveSetup.letKnow') }}</strong>
              @if (s.broadcast.privacy === 'public') {
                <p>{{ locale.t('studio.liveSetup.sharePublic') }}</p>
              } @else if (s.broadcast.privacy === 'unlisted') {
                <p>{{ locale.t('studio.liveSetup.shareUnlisted') }}</p>
              } @else {
                <p>{{ locale.t('studio.liveSetup.sharePrivate') }}</p>
              }
              <label>{{ locale.t('studio.liveSetup.watchLink') }}
                <input #watchLink type="text" readonly [value]="s.broadcast.watchUrl" (focus)="watchLink.select()" />
              </label>
              <button type="button" class="secondary" (click)="copyWatchLink(s.broadcast.watchUrl)">{{ locale.t('studio.liveSetup.copyWatchLink') }}</button>
              @if (copyMessage(); as message) { <p class="yl-muted" role="status">{{ message }}</p> }
              <p class="yl-muted">{{ locale.t('studio.liveSetup.notifyNote') }}</p>
              @if (kind() === 'camera') { <p class="yl-muted">{{ locale.t('studio.liveSetup.cameraNote') }}</p> }
            </div>
          </div>
          <button type="button" class="secondary" (click)="clear()" [disabled]="disabled()">{{ locale.t('studio.liveSetup.change') }}</button>
        </div>
      } @else if (setup()) {
        <div class="yl-tabs" role="tablist">
          <button type="button" role="tab" [class.active]="tab() === 'new'" (click)="tab.set('new')">✨ {{ locale.t('studio.liveSetup.newBroadcast') }}</button>
          <button type="button" role="tab" [class.active]="tab() === 'existing'" (click)="tab.set('existing')">
            📅 {{ locale.t('studio.liveSetup.upcoming', '', { n: setup()!.upcoming.length }) }}
          </button>
        </div>

        @if (tab() === 'existing') {
          @if (setup()!.warning; as w) { <p class="yl-warn">{{ w }}</p> }
          @for (b of setup()!.upcoming; track b.broadcastId) {
            <div class="yl-item">
              <div>
                <strong>{{ b.title || locale.t('studio.liveSetup.untitled') }}</strong>
                <span class="yl-muted">
                  {{ privacyLabel(b.privacy) }}
                  @if (b.scheduledStartTime) { · {{ locale.formatDate(b.scheduledStartTime) }} }
                </span>
              </div>
              <button type="button" class="secondary" (click)="choose(b)">{{ locale.t('studio.liveSetup.useThis') }}</button>
            </div>
          } @empty {
            <p class="yl-muted">{{ locale.t('studio.liveSetup.noUpcoming') }}</p>
          }
        } @else {
          <fieldset class="yl-ai">
            <legend>{{ locale.t('studio.liveSetup.describe') }}</legend>
            <label>{{ locale.t('studio.liveSetup.about') }}
              <input type="text" [(ngModel)]="topic" maxlength="300" [placeholder]="locale.t('studio.liveSetup.aboutPh')" />
            </label>
            <label>{{ locale.t('studio.liveSetup.anythingElse') }} <span class="yl-muted">{{ locale.t('studio.login.optional') }}</span>
              <textarea rows="2" [(ngModel)]="brief" maxlength="1000"
                        [placeholder]="locale.t('studio.liveSetup.briefPh')"></textarea>
            </label>
            <div class="yl-row">
              <label>{{ locale.t('studio.liveSetup.tone') }}
                <select [(ngModel)]="tone">
                  @for (t of tones(); track t) { <option [value]="t">{{ locale.t('studio.liveSetup.tone.' + t, toneLabel(t)) }}</option> }
                </select>
              </label>
              <label>{{ locale.t('studio.liveSetup.contentLanguage') }}
                <select [(ngModel)]="language">
                  <option value="hi">{{ locale.t('studio.liveSetup.langHi') }}</option>
                  <option value="en">{{ locale.t('studio.liveSetup.langEn') }}</option>
                </select>
              </label>
              @if (engines().length > 1) {
                <label>{{ locale.t('studio.liveSetup.engine') }}
                  <select [(ngModel)]="engine">
                    <option value="">{{ locale.t('studio.badge.auto') }}</option>
                    @for (e of engines(); track e.id) { <option [value]="e.id">{{ e.name }}{{ e.runsLocally ? ' ' + locale.t('studio.liveSetup.local') : '' }}</option> }
                  </select>
                </label>
              }
            </div>
            <button type="button" (click)="suggest()" [disabled]="suggesting() || !topic.trim() || disabled()">
              {{ suggesting() ? locale.t('studio.liveSetup.writing') : (title.trim() ? '✨ ' + locale.t('studio.liveSetup.writeAgain') : '✨ ' + locale.t('studio.liveSetup.write')) }}
            </button>
          </fieldset>

          <label>{{ locale.t('studio.liveSetup.title') }} <span class="yl-muted">{{ title.trim().length }}/{{ maxTitle }} · {{ locale.t('studio.liveSetup.titleTokens') }}</span>
            <input type="text" [(ngModel)]="title" [maxlength]="maxTitle" placeholder="🔴 LIVE: …" />
          </label>
          @if (titleOptions().length) {
            <div class="yl-chips" [attr.aria-label]="locale.t('studio.liveSetup.otherTitles')">
              @for (t of titleOptions(); track t) { <button type="button" class="yl-chip" (click)="title = t">{{ t }}</button> }
            </div>
          }

          <label>{{ locale.t('studio.liveSetup.description') }}
            <textarea rows="5" [(ngModel)]="description"></textarea>
          </label>
          @if (sourceVideos().length) {
            <div class="yl-chips">
              <button type="button" class="yl-chip" (click)="addSourceLinks()" [disabled]="hasSourceLinks()">
                {{ hasSourceLinks() ? '✓ ' + locale.t('studio.liveSetup.linksAdded') : '+ ' + (sourceVideos().length === 1 ? locale.t('studio.liveSetup.link1') : locale.t('studio.liveSetup.linkN', '', { n: sourceVideos().length })) }}
              </button>
              <span class="yl-muted">{{ locale.t('studio.liveSetup.originalsNote') }}</span>
            </div>
          }
          @if (descriptionOptions().length) {
            <div class="yl-chips" [attr.aria-label]="locale.t('studio.liveSetup.otherDescriptions')">
              @for (d of descriptionOptions(); track $index) {
                <button type="button" class="yl-chip" (click)="description = d">{{ $index === 0 ? locale.t('studio.liveSetup.shortVersion') : locale.t('studio.liveSetup.detailedVersion') }}</button>
              }
            </div>
          }

          <label>{{ locale.t('studio.liveSetup.tags') }} <span class="yl-muted">{{ tagsLength() }}/500 · {{ locale.t('studio.liveSetup.commas') }}</span>
            <input type="text" [(ngModel)]="tagsText" [placeholder]="locale.t('studio.liveSetup.tagsPh')" />
          </label>
          @if (unusedTagIdeas().length) {
            <div class="yl-chips" [attr.aria-label]="locale.t('studio.liveSetup.moreTags')">
              @for (t of unusedTagIdeas(); track t) { <button type="button" class="yl-chip" (click)="addTag(t)">+ {{ t }}</button> }
            </div>
          }

          <div class="yl-row">
            <label>{{ locale.t('studio.liveSetup.visibility') }}
              <select [(ngModel)]="privacy">
                <option value="public">{{ locale.t('studio.liveSetup.public') }}</option>
                <option value="unlisted">{{ locale.t('studio.liveSetup.unlisted') }}</option>
                <option value="private">{{ locale.t('studio.liveSetup.private') }}</option>
              </select>
            </label>
            <label>{{ locale.t('studio.logs.colCategory') }}
              <select [(ngModel)]="categoryId">
                @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
              </select>
            </label>
            <label>{{ locale.t('studio.liveSetup.audience') }}
              <select [(ngModel)]="madeForKids">
                <option [ngValue]="false">{{ locale.t('studio.liveSetup.notForKids') }}</option>
                <option [ngValue]="true">{{ locale.t('studio.liveSetup.forKids') }}</option>
              </select>
            </label>
          </div>

          <div class="yl-row">
            <label>{{ locale.t('studio.liveSetup.starts') }}
              <select [(ngModel)]="startMode">
                <option value="now">{{ locale.t('studio.liveSetup.startsNow') }}</option>
                <option value="later">{{ locale.t('studio.liveSetup.startsLater') }}</option>
              </select>
            </label>
            @if (startMode === 'later') {
              <label>{{ locale.t('studio.liveSetup.dateTime') }}
                <input type="datetime-local" [(ngModel)]="startAt" />
              </label>
            }
            <label class="yl-check"><input type="checkbox" [(ngModel)]="enableDvr" /> {{ locale.t('studio.liveSetup.dvr') }}</label>
          </div>
          <div class="yl-notify">
            <strong>{{ locale.t('studio.liveSetup.subNotify') }}</strong>
            <p class="yl-muted">{{ locale.t('studio.liveSetup.subNotifyNote') }}</p>
            @if (privacy !== 'public') {
              <p class="yl-warn">{{ locale.t('studio.liveSetup.visibilityWarn', '', { privacy: privacyLabel(privacy) }) }}</p>
            }
            @if (madeForKids) {
              <p class="yl-warn">{{ locale.t('studio.liveSetup.kidsWarn') }}</p>
            }
          </div>

          @if (createProblem(); as p) { <p class="yl-muted">{{ locale.t('studio.liveSetup.toCreate', '', { p: p }) }}</p> }
          <button type="button" (click)="create()" [disabled]="!!createProblem() || creating() || disabled()">
            {{ creating() ? locale.t('studio.liveSetup.creating') : '▶ ' + locale.t('studio.liveSetup.create') }}
          </button>
        }
      }
    }
  `,
  styles: [`
    :host { display: grid; gap: 12px; }
    label { display: grid; gap: 5px; font-size: .88rem; font-weight: 500; }
    .yl-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
    .yl-row > label { flex: 1 1 140px; }
    .yl-grow { flex: 1 1 auto; }
    .yl-check { display: flex; gap: 7px; align-items: center; flex: 0 0 auto; cursor: pointer; }
    .yl-muted { color: var(--muted); font-size: .82rem; font-weight: normal; }
    .yl-err { color: var(--c-red); margin: 0; font-size: 0.85rem; }
    .yl-warn { color: var(--c-yellow); margin: 0; font-size: 0.85rem; }
    .yl-box {
      display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center;
      padding: 12px 14px; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 10px;
      background: linear-gradient(180deg, color-mix(in srgb, var(--surface-3) 72%, transparent), color-mix(in srgb, var(--surface) 85%, transparent));
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }
    .yl-box p { margin: 0; }
    .yl-warnbox { border-color: rgba(245, 158, 11, 0.35); background: linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(245, 158, 11, 0.04)); }
    .yl-ready { border-color: rgba(52, 211, 153, 0.38); background: linear-gradient(135deg, rgba(52, 211, 153, 0.14), rgba(52, 211, 153, 0.04)); }
    .yl-notify { display: grid; gap: 8px; margin-top: 10px; }
    .yl-notify input { width: 100%; }
    .yl-notify button { justify-self: start; }
    .yl-links { display: flex; gap: 12px; margin-top: 6px !important; font-size: 0.82rem; }
    .yl-tabs {
      display: inline-flex; gap: 4px; padding: 3px; border-radius: 10px;
      background: color-mix(in srgb, var(--surface) 65%, transparent); border: 1px solid rgba(148, 163, 184, 0.16); width: fit-content;
    }
    .yl-tabs button {
      background: transparent; color: var(--muted); border: 1px solid transparent;
      border-radius: 7px; padding: 6px 12px; font-size: 0.82rem; font-weight: 600; box-shadow: none;
    }
    .yl-tabs button:hover:not(.active) { color: var(--text); background: var(--ov-1); transform: none; }
    .yl-tabs button.active {
      background: linear-gradient(135deg, rgba(108, 140, 255, 0.24), rgba(168, 85, 247, 0.18));
      color: var(--text); border-color: rgba(108, 140, 255, 0.38);
      box-shadow: 0 2px 8px rgba(108, 140, 255, 0.18);
    }
    .yl-item {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 10px 12px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 10px;
      background: color-mix(in srgb, var(--surface-2) 55%, transparent); transition: border-color 0.15s ease, background 0.15s ease;
    }
    .yl-item:hover { border-color: rgba(108, 140, 255, 0.35); background: color-mix(in srgb, var(--surface-3) 75%, transparent); }
    .yl-item div { display: grid; gap: 2px; min-width: 0; }
    .yl-ai {
      display: grid; gap: 10px; border: 1px solid rgba(108, 140, 255, 0.28);
      background: linear-gradient(135deg, rgba(108, 140, 255, 0.09), rgba(168, 85, 247, 0.05));
      border-radius: 12px; padding: 12px 14px; margin: 0;
    }
    .yl-ai legend { padding: 0 6px; font-size: .86rem; font-weight: 700; color: var(--text-dim); }
    .yl-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .yl-chip {
      background: color-mix(in srgb, var(--surface-3) 78%, transparent); color: var(--text); border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 999px; padding: 4px 11px; font-size: .78rem; max-width: 100%;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: all 0.14s ease;
    }
    .yl-chip:hover { border-color: var(--brand); background: rgba(108, 140, 255, 0.16); color: var(--text); transform: translateY(-1px); }
  `],
})
export class YouTubeLiveSetupComponent implements OnInit {
  protected readonly locale = inject(LocaleService);
  private readonly youtube = inject(YouTubePublishService);
  private readonly router = inject(Router);

  /** What kind of stream it is, so the AI writes for it. */
  readonly kind = input<YouTubeLiveKind>('camera');
  /** A broadcast already chosen, so switching away and back keeps it. */
  readonly initial = input<SelectedYouTubeBroadcast | null>(null);
  /** While on air the choice is locked. */
  readonly disabled = input(false);
  /** YouTube videos being restreamed, offered as links in the description. */
  readonly sourceVideos = input<{ videoId: string; title: string }[]>([]);
  /** Details to fill the form with, e.g. from a saved preset. A new object each time refills it. */
  readonly draft = input<LiveStreamPresetYouTube | null>(null);
  readonly broadcastChange = output<SelectedYouTubeBroadcast | null>();

  readonly maxTitle = 100;

  readonly loading = signal(true);
  readonly configured = signal(false);
  readonly channels = signal<YouTubeChannel[]>([]);
  readonly categories = signal<YouTubeCategory[]>([]);
  readonly channelId = signal('');
  readonly setup = signal<YouTubeLiveSetup | null>(null);
  readonly tab = signal<'new' | 'existing'>('new');
  readonly selected = signal<SelectedYouTubeBroadcast | null>(null);
  readonly error = signal<string | null>(null);
  readonly copyMessage = signal<string | null>(null);
  readonly busy = signal(false);
  readonly suggesting = signal(false);
  readonly creating = signal(false);
  readonly engines = signal<YouTubeSuggestEngine[]>([]);
  readonly toneLabel = toneLabel;
  readonly tones = signal<string[]>(['auto']);
  readonly titleOptions = signal<string[]>([]);
  readonly descriptionOptions = signal<string[]>([]);
  readonly tagIdeas = signal<string[]>([]);
  /** Bumped when tags change, so computed values over the plain tags field refresh. */
  private readonly tagsVersion = signal(0);

  readonly selectedChannel = computed(() => this.channels().find((c) => c.channelId === this.channelId()));

  topic = '';
  brief = '';
  tone = 'auto';
  language = 'hi';
  engine = '';
  title = '';
  description = '';
  private _tagsText = '';
  privacy: YouTubePrivacy = 'public';
  categoryId = '24';
  madeForKids = false;
  startMode: 'now' | 'later' = 'now';
  startAt = '';
  enableDvr = true;

  /** A draft that arrived before the channels were loaded. */
  private pendingDraft: LiveStreamPresetYouTube | null = null;

  constructor() {
    // The page owns the choice: a broadcast it sets (or clears after streaming to it) shows here.
    effect(() => {
      const initial = this.initial();
      untracked(() => {
        this.selected.set(initial);
        this.copyMessage.set(null);
      });
    });
    effect(() => {
      const draft = this.draft();
      if (draft) untracked(() => void this.applyDraft(draft));
    });
  }

  get tagsText(): string { return this._tagsText; }
  set tagsText(value: string) { this._tagsText = value; this.tagsVersion.update((v) => v + 1); }

  readonly tagsLength = computed(() => { this.tagsVersion(); return youTubeTagsLength(parseYouTubeTags(this._tagsText)); });
  readonly unusedTagIdeas = computed(() => {
    this.tagsVersion();
    const used = new Set(parseYouTubeTags(this._tagsText).map((t) => t.toLowerCase()));
    return this.tagIdeas().filter((t) => !used.has(t.toLowerCase())).slice(0, 15);
  });

  async ngOnInit(): Promise<void> {
    if (this.initial()) this.selected.set(this.initial());
    const prefs = this.readPrefs();
    if (prefs.tone) this.tone = prefs.tone;
    if (prefs.language === 'en' || prefs.language === 'hi') this.language = prefs.language;
    if (prefs.engine) this.engine = prefs.engine;

    try {
      const status = await firstValueFrom(this.youtube.status());
      this.configured.set(status.configured);
      this.channels.set(status.channels);
      this.categories.set(status.categories);
      const first = status.channels.find((c) => c.channelId === prefs.channelId) ?? status.channels[0];
      if (first) await this.pickChannel(first.channelId);
    } catch (err: unknown) {
      this.error.set(this.message(err, this.locale.t('studio.liveSetup.err.channels')));
    } finally {
      this.loading.set(false);
    }
    if (this.pendingDraft) await this.applyDraft(this.pendingDraft);

    // Engines and tones are a nicety; the panel works with Auto without them.
    try {
      const options = await firstValueFrom(this.youtube.suggestOptions());
      this.engines.set(options.engines);
      if (options.tones.length) this.tones.set(options.tones);
      if (this.engine && !options.engines.some((e) => e.id === this.engine)) this.engine = '';
    } catch {
      this.engines.set([]);
    }
  }

  async pickChannel(channelId: string): Promise<void> {
    this.channelId.set(channelId);
    this.setup.set(null);
    this.error.set(null);
    this.writePrefs();
    if (!channelId || this.selectedChannel()?.needsReconnect) return;
    try {
      const setup = await firstValueFrom(this.youtube.liveSetup(channelId));
      if (this.channelId() !== channelId) return;
      this.setup.set(setup);
      this.privacy = setup.privacy;
      this.categoryId = setup.categoryId;
      this.madeForKids = setup.madeForKids;
      if (!this.tagsText.trim() && setup.tags.length) this.tagsText = setup.tags.join(', ');
      if (!this.description.trim() && setup.descriptionFooter) this.description = setup.descriptionFooter;
    } catch (err: unknown) {
      this.error.set(this.message(err, this.locale.t('studio.liveSetup.err.settings')));
    }
  }

  async connect(): Promise<void> {
    this.busy.set(true);
    try {
      const url = await firstValueFrom(this.youtube.startConnect(this.router.url));
      window.location.assign(url);
    } catch (err: unknown) {
      this.error.set(this.message(err, this.locale.t('studio.liveSetup.err.connect')));
      this.busy.set(false);
    }
  }

  async copyWatchLink(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.copyMessage.set(this.locale.t('studio.liveSetup.copied'));
    } catch {
      this.copyMessage.set(this.locale.t('studio.liveSetup.copyFailed'));
    }
  }

  async suggest(): Promise<void> {
    if (!this.topic.trim() || this.suggesting()) return;
    this.suggesting.set(true);
    this.error.set(null);
    this.writePrefs();
    try {
      const s = await firstValueFrom(this.youtube.liveSuggest({
        topic: this.topic.trim(),
        brief: this.brief.trim() || undefined,
        tone: this.tone,
        language: this.language,
        kind: this.kind(),
        channelId: this.channelId() || undefined,
        providerId: this.engine || undefined,
        fresh: !!this.title.trim(),
      }));
      this.title = s.title;
      this.description = s.description;
      // The channel's default tags stay; the AI's are added after them.
      const tags = parseYouTubeTags([...(this.setup()?.tags ?? []), ...s.tags].join(','));
      this.tagsText = tags.join(', ');
      this.titleOptions.set(s.titleOptions ?? []);
      this.descriptionOptions.set(s.descriptionOptions ?? []);
      this.tagIdeas.set(s.tagIdeas ?? []);
    } catch (err: unknown) {
      this.error.set(this.message(err, this.locale.t('studio.liveSetup.err.ai')));
    } finally {
      this.suggesting.set(false);
    }
  }

  /** Fills the form from saved details: the channel (when it is still connected), then everything else. */
  async applyDraft(draft: LiveStreamPresetYouTube): Promise<void> {
    if (this.loading()) {
      this.pendingDraft = draft;
      return;
    }
    this.pendingDraft = null;
    if (draft.channelId !== this.channelId() && this.channels().some((c) => c.channelId === draft.channelId)) {
      await this.pickChannel(draft.channelId);
    }
    this.topic = draft.topic ?? '';
    this.brief = draft.brief ?? '';
    if (draft.tone) this.tone = draft.tone;
    if (draft.language === 'en' || draft.language === 'hi') this.language = draft.language;
    this.title = draft.title;
    this.description = draft.description;
    this.tagsText = draft.tags.join(', ');
    this.privacy = draft.privacy;
    this.categoryId = draft.categoryId;
    this.madeForKids = draft.madeForKids;
    this.enableDvr = draft.enableDvr;
    this.startMode = 'now';
    this.tab.set('new');
  }

  /** The form as it stands, for saving in a preset; null without a channel or a title. A picked upcoming broadcast supplies its title. */
  currentDraft(): LiveStreamPresetYouTube | null {
    const picked = this.selected()?.broadcast;
    const title = this.title.trim() || picked?.title?.trim() || '';
    if (!this.channelId() || !title) return null;
    return {
      channelId: this.channelId(),
      topic: this.topic.trim() || null,
      brief: this.brief.trim() || null,
      tone: this.tone,
      language: this.language,
      title,
      description: this.description.trim(),
      tags: parseYouTubeTags(this.tagsText),
      categoryId: this.categoryId,
      privacy: this.title.trim() ? this.privacy : ((picked?.privacy as LiveStreamPresetYouTube['privacy'] | undefined) ?? this.privacy),
      madeForKids: this.madeForKids,
      enableDvr: this.enableDvr,
    };
  }

  addTag(tag: string): void {
    const tags = parseYouTubeTags(`${this.tagsText},${tag}`);
    if (youTubeTagsLength(tags) <= 500) this.tagsText = tags.join(', ');
  }

  /** The block linking to the restreamed videos, in the same form uploads use for related videos. */
  sourceLinksBlock(): string {
    return relatedVideosBlock(this.sourceVideos().slice(0, MAX_RELATED_VIDEOS));
  }

  hasSourceLinks(): boolean {
    const block = this.sourceLinksBlock();
    return !!block && this.description.includes(block);
  }

  addSourceLinks(): void {
    const block = this.sourceLinksBlock();
    if (!block || this.hasSourceLinks()) return;
    this.description = this.description.trim() ? `${this.description.trim()}\n\n${block}` : block;
  }

  createProblem(): string | null {
    if (!this.title.trim()) return this.locale.t('studio.liveSetup.prob.title');
    if (/[<>]/.test(this.title) || /[<>]/.test(this.description)) return this.locale.t('studio.liveSetup.prob.angle');
    if (this.tagsLength() > 500) return this.locale.t('studio.liveSetup.prob.tags');
    if (this.startMode === 'later') {
      const at = this.startAt ? new Date(this.startAt) : null;
      if (!at || Number.isNaN(at.getTime()) || at.getTime() < Date.now()) return this.locale.t('studio.liveSetup.prob.future');
    }
    return null;
  }

  async create(): Promise<void> {
    if (this.createProblem() || this.creating()) return;
    const channel = this.selectedChannel();
    if (!channel) return;
    this.creating.set(true);
    this.error.set(null);
    try {
      const broadcast = await firstValueFrom(this.youtube.createBroadcast(channel.channelId, {
        title: expandBroadcastTokens(this.title.trim()),
        description: expandBroadcastTokens(this.description.trim()),
        tags: parseYouTubeTags(this.tagsText),
        categoryId: this.categoryId,
        privacy: this.privacy,
        madeForKids: this.madeForKids,
        // This upload-metadata field is not a live-broadcast notification control.
        notifySubscribers: true,
      }, this.startMode === 'later' ? new Date(this.startAt).toISOString() : null, this.enableDvr));
      this.select({ channelId: channel.channelId, channelTitle: channel.channelTitle, broadcast });
    } catch (err: unknown) {
      this.error.set(this.message(err, this.locale.t('studio.liveSetup.err.create')));
    } finally {
      this.creating.set(false);
    }
  }

  choose(broadcast: YouTubeLiveBroadcast): void {
    const channel = this.selectedChannel();
    if (channel) this.select({ channelId: channel.channelId, channelTitle: channel.channelTitle, broadcast });
  }

  clear(): void {
    this.selected.set(null);
    this.copyMessage.set(null);
    this.broadcastChange.emit(null);
    // A fresh list, so a broadcast just created shows under "Upcoming".
    void this.pickChannel(this.channelId());
  }

  privacyLabel(privacy: string): string {
    return privacy === 'public'
      ? this.locale.t('studio.liveSetup.public')
      : privacy === 'unlisted' ? this.locale.t('studio.liveSetup.unlisted') : this.locale.t('studio.liveSetup.private');
  }

  private select(selection: SelectedYouTubeBroadcast): void {
    this.selected.set(selection);
    this.copyMessage.set(null);
    this.broadcastChange.emit(selection);
  }

  private message(err: unknown, fallback: string): string {
    return err instanceof ApiFailure ? err.message : fallback;
  }

  private readPrefs(): Prefs {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return {};
      const p = parsed as Record<string, unknown>;
      const str = (v: unknown) => (typeof v === 'string' && v.length <= 128 ? v : undefined);
      return { channelId: str(p['channelId']), tone: str(p['tone']), language: str(p['language']), engine: str(p['engine']) };
    } catch {
      return {};
    }
  }

  private writePrefs(): void {
    try {
      const prefs: Prefs = { channelId: this.channelId(), tone: this.tone, language: this.language, engine: this.engine };
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Storage unavailable (private window); remembering is only a convenience.
    }
  }
}
