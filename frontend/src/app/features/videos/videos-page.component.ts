import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/services/api.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { RangePickerComponent } from './range-picker/range-picker.component';
import { ShortsBoardComponent } from '../shorts/shorts-board.component';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import {
  CreateEditBody, CreateEditMode, EDIT_CATEGORY_SUGGESTIONS, EDIT_FORMATS, EditFormat, EditStatusBadge, ProjectEdit, SHORTS_MAX_SECONDS,
  editNameTaken, editStatusBadge, nextEditName,
} from '../../core/models/api.models';
import { LocaleService } from '../../core/services/locale.service';
import { VideoDateStyle, videoFmt, videoFormatDate } from '../../core/i18n/video.i18n';

type SortKey = 'recent' | 'number' | 'name' | 'longest';

const BADGE_VARIANT: Record<EditStatusBadge['kind'], string> = {
  yt: 'yt', 'yt-marked': 'ytMarked', exported: 'exported', exporting: 'exporting', failed: 'failed', none: 'none',
};

/** Where a video stands on its way out: the filter chips under the search. */
type StatusFilter = 'All' | 'NotUploaded' | 'NotExported' | 'ExportedOnly' | 'OnYouTube';

/** What the create / details dialog is editing. */
interface EditForm {
  name: string;
  format: EditFormat;
  category: string;
  tags: string;
  mode: CreateEditMode;
  sourceEditId: string | null;
  rangeStart: number;
  rangeEnd: number;
  openAfter: boolean;
}

/**
 * Every cut of a project - the full video, Shorts, teasers - in one place. Each cut uses
 * the same project assets but keeps its own timeline, so a Short can be carved out of the
 * full video and both stay editable.
 */
@Component({
  selector: 'app-videos-page',
  standalone: true,
  imports: [
    RangePickerComponent,
    RouterLink,
    ShortsBoardComponent,
    LoadingStateComponent,
    UiPaginationComponent,
    UiEmptyStateComponent,
    UiMarkButtonComponent,
  ],
  templateUrl: './videos-page.component.html',
  styleUrl: './videos-page.component.css',
})
export class VideosPageComponent {
  private readonly uiLocale = inject(LocaleService);
  protected tr(key: string, params?: Record<string, string | number | null | undefined>): string {
    return videoFmt(this.uiLocale.t(key, key), params);
  }
  protected fmtDate(value: string | number | Date | null | undefined, style: VideoDateStyle = 'medium'): string {
    return videoFormatDate(value, this.uiLocale.locale(), style);
  }

  private readonly api = inject(ApiService);
  private readonly store = inject(ProjectStore);
  private readonly status = inject(StatusService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly marks = inject(UiMarksService);

  readonly formats = EDIT_FORMATS;
  readonly shortsMax = SHORTS_MAX_SECONDS;

  readonly projectId = computed(() => this.store.project()?.id ?? null);
  readonly edits = signal<ProjectEdit[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);

  // --- filters, view mode & pagination
  readonly search = signal('');
  readonly formatFilter = signal<EditFormat | 'All'>('All');
  readonly categoryFilter = signal<string | null>(null);
  readonly statusFilter = signal<StatusFilter>('All');
  readonly markedOnly = signal(false);
  readonly sort = signal<SortKey>('recent');
  readonly viewMode = signal<'grid' | 'list'>('grid');
  readonly currentPage = signal(1);
  readonly pageSize = signal(12);

  readonly markedCount = computed(() =>
    this.edits().filter((e) => this.marks.hasAnyMark('videos', e.id)).length
  );

  readonly hasActiveFilters = computed(() =>
    this.search().trim().length > 0 ||
    this.formatFilter() !== 'All' ||
    this.categoryFilter() !== null ||
    this.statusFilter() !== 'All' ||
    this.markedOnly()
  );

  /** The shared status badge, with its label and tooltip in the UI language. */
  badge(e: ProjectEdit): EditStatusBadge {
    const b = editStatusBadge(e);
    const variant = !e.publish ? 'noPublish' : BADGE_VARIANT[b.kind];
    const issue = b.kind === 'yt' && e.publish?.youTubeHealth ? b.label.replace(/^On YouTube/, '') : '';
    return { kind: b.kind, label: this.tr(`studio.video.videos.badge.${variant}`) + issue, title: this.tr(`studio.video.videos.badgeTitle.${variant}`) };
  }

  readonly statusCounts = computed(() => {
    const c: Record<StatusFilter, number> = { All: 0, NotUploaded: 0, NotExported: 0, ExportedOnly: 0, OnYouTube: 0 };
    for (const e of this.edits()) for (const k of Object.keys(c) as StatusFilter[]) if (this.matchesStatus(e, k)) c[k]++;
    return c;
  });

  readonly categories = computed(() => {
    const set = new Set<string>();
    for (const e of this.edits()) if (e.category) set.add(e.category);
    return [...set].sort((a, b) => a.localeCompare(b));
  });

  readonly categorySuggestions = computed(() =>
    [...new Set([...this.categories(), ...EDIT_CATEGORY_SUGGESTIONS])]);

  readonly formatCounts = computed(() => {
    const counts: Record<string, number> = { All: this.edits().length, Video: 0, Short: 0, Square: 0 };
    for (const e of this.edits()) counts[e.format] = (counts[e.format] ?? 0) + 1;
    return counts;
  });

  readonly visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    const fmt = this.formatFilter();
    const cat = this.categoryFilter();
    const markedOnly = this.markedOnly();
    const list = this.edits().filter((e) =>
      (fmt === 'All' || e.format === fmt)
      && (!cat || e.category === cat)
      && (!markedOnly || this.marks.hasAnyMark('videos', e.id))
      && this.matchesStatus(e, this.statusFilter())
      && (!q || e.name.toLowerCase().includes(q) || `#${e.number}` === q
        || (e.category ?? '').toLowerCase().includes(q)
        || e.tags.some((t) => t.toLowerCase().includes(q))));
    const by = this.sort();
    return [...list].sort((a, b) =>
      by === 'name' ? a.name.localeCompare(b.name)
        : by === 'longest' ? b.durationSeconds - a.durationSeconds
          : by === 'number' ? b.number - a.number
            : b.updatedAt.localeCompare(a.updatedAt));
  });

  readonly safePage = computed(() => {
    const pages = Math.max(1, Math.ceil(this.visible().length / this.pageSize()));
    return Math.min(Math.max(1, this.currentPage()), pages);
  });

  readonly paginatedVisible = computed(() => {
    const list = this.visible();
    const start = (this.safePage() - 1) * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  setSearch(q: string): void {
    this.search.set(q);
    this.currentPage.set(1);
  }

  setFormatFilter(fmt: EditFormat | 'All'): void {
    this.formatFilter.set(fmt);
    this.currentPage.set(1);
  }

  setStatusFilter(st: StatusFilter): void {
    this.statusFilter.set(st);
    this.currentPage.set(1);
  }

  setCategoryFilter(cat: string | null): void {
    this.categoryFilter.set(cat);
    this.currentPage.set(1);
  }

  toggleMarkedOnly(): void {
    this.markedOnly.update((v) => !v);
    this.currentPage.set(1);
  }

  setSort(s: SortKey): void {
    this.sort.set(s);
    this.currentPage.set(1);
  }

  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.search.set('');
    this.formatFilter.set('All');
    this.categoryFilter.set(null);
    this.statusFilter.set('All');
    this.markedOnly.set(false);
    this.currentPage.set(1);
  }

  // --- dialog
  readonly dialog = signal<{ kind: 'create' } | { kind: 'details'; edit: ProjectEdit } | null>(null);
  readonly form = signal<EditForm>(this.blankForm());
  readonly confirmDeleteId = signal<string | null>(null);

  readonly formSource = computed(() => this.edits().find((e) => e.id === this.form().sourceEditId) ?? null);
  /** Lengths read from the timelines themselves by the preview; the listing can be stale. */
  private readonly measuredLengths = signal<Record<string, number>>({});
  readonly formSourceLength = computed(() => {
    const src = this.formSource();
    return src ? this.measuredLengths()[src.id] ?? src.durationSeconds : 0;
  });
  readonly formRangeLength = computed(() => Math.max(0, this.form().rangeEnd - this.form().rangeStart));
  readonly formError = computed<string | null>(() => {
    const f = this.form();
    if (!f.name.trim()) return this.tr('studio.video.videos.err.giveName');
    const d = this.dialog();
    if (editNameTaken(f.name, this.edits(), d?.kind === 'details' ? d.edit.id : undefined)) {
      return this.tr('studio.video.videos.err.nameTaken');
    }
    if (this.dialog()?.kind !== 'create') return null;
    if (f.mode !== 'Blank' && !f.sourceEditId) return this.tr('studio.video.videos.err.chooseSource');
    if (f.mode === 'Range' && this.formRangeLength() < 1) return this.tr('studio.video.videos.err.rangeTooShort');
    return null;
  });

  private readonly query = toSignal(this.route.queryParamMap);

  constructor() {
    effect(() => {
      const id = this.projectId();
      if (id) untracked(() => this.load(id));
    });

    // ?create=1&from=<id>: opened from the editor's "New video or Short from this one".
    effect(() => {
      const q = this.query();
      const list = this.edits();
      if (!q?.get('create') || list.length === 0) return;
      untracked(() => {
        const from = list.find((e) => e.id === q.get('from'));
        this.openCreate(from ?? null, from ? 'Range' : 'Blank');
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      });
    });
  }

  private load(projectId: string): void {
    this.loading.set(true);
    this.api.listEdits(projectId).subscribe({
      next: (list) => {
        if (this.projectId() !== projectId) return;
        this.edits.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.status.error.set(this.tr('studio.video.videos.err.load'));
      },
    });
  }

  // --- marking a video as uploaded to YouTube outside the app
  readonly markingId = signal<string | null>(null);
  readonly markUrl = signal('');

  private matchesStatus(e: ProjectEdit, f: StatusFilter): boolean {
    const p = e.publish;
    const onYouTube = p?.youTubeState === 'Uploaded' || p?.youTubeState === 'MarkedUploaded';
    switch (f) {
      case 'NotUploaded': return !onYouTube;
      case 'NotExported': return !onYouTube && p?.exportState !== 'Exported';
      case 'ExportedOnly': return !onYouTube && p?.exportState === 'Exported';
      case 'OnYouTube': return onYouTube;
      default: return true;
    }
  }

  startMarking(e: ProjectEdit): void {
    this.markUrl.set('');
    this.markingId.set(e.id);
  }

  /** "I uploaded it myself" - with the link if the user has it - or taking that mark back. */
  setUploaded(e: ProjectEdit, uploaded: boolean): void {
    const id = this.projectId();
    if (!id || this.busy()) return;
    this.busy.set(true);
    this.api.markEditUploaded(id, e.id, uploaded, uploaded ? this.markUrl().trim() : null).subscribe({
      next: (saved) => {
        this.edits.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
        this.markingId.set(null);
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.status.error.set(err instanceof ApiFailure && err.message ? err.message : this.tr('studio.video.videos.err.youtubeStatus'));
      },
    });
  }

  // --- helpers for the template

  thumbUrl(e: ProjectEdit): string | null {
    return e.thumbnailAssetId ? this.api.assetThumbnailUrl(e.thumbnailAssetId) : null;
  }

  ratio(format: EditFormat): string {
    return EDIT_FORMATS.find((f) => f.value === format)?.ratio ?? '16:9';
  }

  formatLabel(format: EditFormat): string {
    const label = EDIT_FORMATS.find((f) => f.value === format)?.label ?? format;
    return this.uiLocale.t(`studio.video.format.${format}`, '') || label;
  }

  sourceName(e: ProjectEdit): string | null {
    return e.sourceEditId ? this.edits().find((x) => x.id === e.sourceEditId)?.name ?? this.tr('studio.video.videos.deletedVideo') : null;
  }

  clock(seconds: number | null | undefined): string {
    const s = Math.max(0, Math.round(seconds ?? 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  }

  ago(iso: string): string {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return this.tr('studio.video.videos.ago.now');
    if (diff < 3600) return this.tr('studio.video.videos.ago.min', { n: Math.floor(diff / 60) });
    if (diff < 86400) return this.tr('studio.video.videos.ago.hour', { n: Math.floor(diff / 3600) });
    if (diff < 86400 * 30) return this.tr('studio.video.videos.ago.day', { n: Math.floor(diff / 86400) });
    return this.fmtDate(iso, 'mediumDate');
  }

  // --- actions

  open(e: ProjectEdit): void {
    const id = this.projectId();
    if (id) this.router.navigate(['/projects', id, 'clips'], { queryParams: { edit: e.id } });
  }

  private blankForm(): EditForm {
    return {
      name: '', format: 'Video', category: '', tags: '', mode: 'Blank',
      sourceEditId: null, rangeStart: 0, rangeEnd: 60, openAfter: true,
    };
  }

  openCreate(from: ProjectEdit | null = null, mode: CreateEditMode = 'Blank', format: EditFormat = from ? 'Short' : 'Video'): void {
    const length = from?.durationSeconds ?? 0;
    const end = format === 'Short' ? Math.min(length, 60) : length;
    this.form.set({
      ...this.blankForm(),
      name: nextEditName(format, this.edits()),
      format,
      category: format === 'Short' ? 'Short' : '',
      mode: from ? mode : 'Blank',
      sourceEditId: from?.id ?? this.edits()[0]?.id ?? null,
      rangeStart: 0,
      rangeEnd: end > 0 ? end : 60,
    });
    this.dialog.set({ kind: 'create' });
  }

  openDetails(e: ProjectEdit): void {
    this.form.set({ ...this.blankForm(), name: e.name, format: e.format, category: e.category ?? '', tags: e.tags.join(', ') });
    this.dialog.set({ kind: 'details', edit: e });
  }

  closeDialog(): void { this.dialog.set(null); }

  patchForm(patch: Partial<EditForm>): void {
    this.form.update((f) => ({ ...f, ...patch }));
  }

  /** Picking a Short caps the kept part at the Shorts limit if it was longer. */
  setFormat(format: EditFormat): void {
    const f = this.form();
    const patch: Partial<EditForm> = { format };
    if (format === 'Short' && f.rangeEnd - f.rangeStart > SHORTS_MAX_SECONDS) {
      patch.rangeEnd = f.rangeStart + Math.min(60, SHORTS_MAX_SECONDS);
    }
    if (format === 'Short' && !f.category) patch.category = 'Short';
    this.patchForm(patch);
  }

  setSource(id: string): void {
    const src = this.edits().find((e) => e.id === id);
    this.patchForm({ sourceEditId: id });
    const len = this.measuredLengths()[id] ?? src?.durationSeconds ?? 0;
    if (len > 0) this.fitRangeInto(len);
  }

  /** The part to keep, as the range picker proposes it: clamped to the source, at least 1 s. */
  setRangeBoth(start: number, end: number): void {
    const len = this.formSourceLength();
    const max = len > 0 ? len : 24 * 3600;
    const round = (v: number) => Math.round(Math.max(0, Math.min(max, v)) * 10) / 10;
    let s = round(start);
    let e = round(end);
    if (e - s < 1) {
      if (s + 1 <= max) e = round(s + 1);
      else s = round(e - 1);
    }
    this.patchForm({ rangeStart: s, rangeEnd: e });
  }

  /**
   * The preview read the source's real length. A fresh dialog whose default part ran past
   * the listed (possibly stale or zero) length is pulled back inside it.
   */
  setSourceLength(editId: string, seconds: number): void {
    this.measuredLengths.update((m) => ({ ...m, [editId]: seconds }));
    if (this.form().sourceEditId === editId) this.fitRangeInto(seconds);
  }

  /** Keeps the part's length where it can, sliding it back inside a source of `seconds`. */
  private fitRangeInto(seconds: number): void {
    const f = this.form();
    if (f.rangeEnd > seconds || f.rangeStart >= seconds) {
      const span = Math.min(f.rangeEnd - f.rangeStart, seconds);
      const start = Math.min(f.rangeStart, Math.max(0, seconds - span));
      this.setRangeBoth(start, start + span);
    }
  }

  private parseTags(text: string): string[] {
    return text.split(',').map((t) => t.trim()).filter(Boolean);
  }

  submit(): void {
    const id = this.projectId();
    const d = this.dialog();
    if (!id || !d || this.formError() || this.busy()) return;
    const f = this.form();
    this.busy.set(true);

    if (d.kind === 'details') {
      this.api.updateEdit(id, d.edit.id, {
        name: f.name.trim(), format: f.format, category: f.category.trim(), tags: this.parseTags(f.tags),
      }).subscribe({
        next: (saved) => {
          this.edits.update((list) => list.map((e) => (e.id === saved.id ? saved : e)));
          this.busy.set(false);
          this.closeDialog();
        },
        error: (err: unknown) => { this.busy.set(false); this.status.error.set(this.failMessage(err, this.tr('studio.video.videos.err.save'))); },
      });
      return;
    }

    const body: CreateEditBody = {
      name: f.name.trim(),
      format: f.format,
      category: f.category.trim() || null,
      tags: this.parseTags(f.tags),
      mode: f.mode,
      sourceEditId: f.mode === 'Blank' ? null : f.sourceEditId,
      rangeStart: f.mode === 'Range' ? f.rangeStart : null,
      rangeEnd: f.mode === 'Range' ? f.rangeEnd : null,
    };
    this.api.createEdit(id, body).subscribe({
      next: (created) => {
        this.edits.update((list) => [created, ...list]);
        this.busy.set(false);
        this.closeDialog();
        if (f.openAfter) this.open(created);
      },
      error: (err: unknown) => { this.busy.set(false); this.status.error.set(this.failMessage(err, this.tr('studio.video.videos.err.create'))); },
    });
  }

  /** A duplicate name is the user's to fix, so the server's wording is shown as is. */
  private failMessage(err: unknown, fallback: string): string {
    return err instanceof ApiFailure && err.status === 409 && err.message ? err.message : fallback;
  }

  duplicate(e: ProjectEdit): void {
    const id = this.projectId();
    if (!id || this.busy()) return;
    this.busy.set(true);
    this.api.duplicateEdit(id, e.id).subscribe({
      next: (copy) => { this.edits.update((list) => [copy, ...list]); this.busy.set(false); },
      error: () => { this.busy.set(false); this.status.error.set(this.tr('studio.video.videos.err.duplicate')); },
    });
  }

  remove(e: ProjectEdit): void {
    const id = this.projectId();
    if (!id || this.busy()) return;
    this.busy.set(true);
    this.api.deleteEdit(id, e.id).subscribe({
      next: () => {
        this.edits.update((list) => list.filter((x) => x.id !== e.id));
        this.confirmDeleteId.set(null);
        this.busy.set(false);
      },
      error: () => {
        this.busy.set(false);
        this.confirmDeleteId.set(null);
        this.status.error.set(this.edits().length <= 1
          ? this.tr('studio.video.videos.err.keepOne')
          : this.tr('studio.video.videos.err.delete'));
      },
    });
  }
}
