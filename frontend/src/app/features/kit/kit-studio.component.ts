import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { ApiService } from '../../core/services/api.service';
import { BuiltInProp, KitCatalog, KitColors, KitItem, KitItemInput, KitKind, KitService } from '../../core/services/kit.service';
import { ProjectStore } from '../../core/services/project-store';
import { StatusService } from '../../core/services/status.service';
import { UiMarksService } from '../../core/services/ui-marks.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { UiConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiFilterBarComponent, UiFilterChip, UiSortOption } from '../../shared/ui/filter-bar.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { KitModelPreviewComponent } from './kit-model-preview.component';
import { LocaleService } from '../../core/services/locale.service';
import { StudioEnglishTextPipe, StudioTextPipe, registerStudioLocale, ui, uiMark } from '../clips/i18n/studio-text.pipe';

type Tab = 'Character' | 'Prop' | 'Set';

/** An editable copy of a kit item (keywords as one comma-separated line). */
interface Draft {
  id: string | null;
  kind: KitKind;
  name: string;
  keywords: string;
  look: string;
  role: string;
  colors: KitColors;
  baseProp: string;
  colorHex: string;
  grip: string;
  sizeMeters: number;
  scale: number;
  settings: string[];
  referenceAssetIds: Record<string, string>;
}

const COLOR_KEYS: { key: keyof KitColors; label: string }[] = [
  { key: 'hair', label: uiMark('Hair') },
  { key: 'skin', label: uiMark('Skin') },
  { key: 'top', label: uiMark('Top / kurta / shirt') },
  { key: 'lower', label: uiMark('Dhoti / pants') },
  { key: 'shoes', label: uiMark('Shoes') },
];

/**
 * The 3D Kit: the project's own characters, utensils and props, and sets for the 3D renderer. Items can be made
 * by hand, generated from a script's cast, imported or exported as cards and .glb models, and characters can take
 * their colours from reference pictures (front, side, back, 360).
 */
@Component({
  selector: 'app-kit-studio',
  imports: [StudioTextPipe, StudioEnglishTextPipe,
    FormsModule,
    KitModelPreviewComponent,
    UiFilterBarComponent,
    UiPaginationComponent,
    UiMarkButtonComponent,
    UiEmptyStateComponent,
    LoadingStateComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './kit-studio.component.html',
  styleUrls: ['./kit-studio.component.css'],
})
export class KitStudioComponent {
  /** Lets `ui()` status lines follow the UI language picker. */
  private readonly uiLocale = registerStudioLocale(inject(LocaleService));
  private readonly kit = inject(KitService);
  private readonly api = inject(ApiService);
  readonly store = inject(ProjectStore);
  private readonly status = inject(StatusService);
  private readonly marks = inject(UiMarksService);

  readonly colorKeys = COLOR_KEYS;
  readonly tab = signal<Tab>('Character');
  readonly items = signal<KitItem[]>([]);
  readonly catalog = signal<KitCatalog | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly draft = signal<Draft | null>(null);
  readonly showGenerate = signal(false);
  readonly generateScript = signal('');
  readonly generateProps = signal(true);
  readonly propFilter = signal('');
  readonly query = signal('');
  readonly modelChip = signal<'all' | 'glb' | 'procedural'>('all');
  readonly markedOnly = signal(false);
  readonly sortBy = signal<'name' | 'model'>('name');
  readonly page = signal(1);
  readonly pageSize = signal(12);
  readonly pageSizeOptions: readonly number[] = [12, 24, 48];
  readonly sortOptions: readonly UiSortOption[] = [
    { value: 'name', label: uiMark('Name A–Z') },
    { value: 'model', label: uiMark('3D .glb first') },
  ];
  /** The sort labels in the active UI language. */
  readonly sortOptionsShown = computed(() => this.sortOptions.map((o) => ({ ...o, label: ui(o.label) })));
  readonly deleteTarget = signal<KitItem | null>(null);

  readonly tabItemLabel = computed(() => {
    switch (this.tab()) {
      case 'Prop': return ui('props');
      case 'Set': return ui('sets');
      default: return ui('characters');
    }
  });

  readonly tabItems = computed(() => this.items().filter((i) => i.kind === this.tab()));

  readonly filterChips = computed<readonly UiFilterChip[]>(() => {
    const list = this.tabItems();
    const glb = list.filter((i) => i.hasModel).length;
    return [
      { id: 'all', label: ui('All'), count: list.length },
      { id: 'glb', label: ui('With .glb model'), count: glb, tone: 'ok' },
      { id: 'procedural', label: ui('Built-in / procedural'), count: list.length - glb, tone: 'brand' },
    ];
  });

  readonly markedTabCount = computed(() =>
    this.tabItems().filter((i) => this.marks.hasAnyMark('kit-items', i.id)).length);

  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const chip = this.modelChip();
    const marked = this.markedOnly();
    const sort = this.sortBy();
    const filtered = this.tabItems().filter((item) => {
      if (chip === 'glb' && !item.hasModel) return false;
      if (chip === 'procedural' && item.hasModel) return false;
      if (marked && !this.marks.hasAnyMark('kit-items', item.id)) return false;
      if (!q) return true;
      const hay = [
        item.name,
        item.role,
        item.look,
        item.baseProp,
        this.propLabel(item.baseProp),
        item.modelFileName,
        ...item.keywords,
        ...item.settings,
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'model') return (Number(b.hasModel) - Number(a.hasModel)) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
  });

  readonly pagedVisible = computed(() => {
    const list = this.visible();
    const size = Math.max(1, this.pageSize());
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    const p = Math.min(Math.max(1, this.page()), totalPages);
    const start = (p - 1) * size;
    return list.slice(start, start + size);
  });

  switchTab(next: Tab): void {
    this.tab.set(next);
    this.page.set(1);
  }

  onQueryChange(q: string): void {
    this.query.set(q);
    this.page.set(1);
  }

  onModelChipChange(chip: string): void {
    if (chip === 'all' || chip === 'glb' || chip === 'procedural') {
      this.modelChip.set(chip);
      this.page.set(1);
    }
  }

  onSortChange(sort: string): void {
    if (sort === 'name' || sort === 'model') {
      this.sortBy.set(sort);
      this.page.set(1);
    }
  }

  onMarkedOnlyChange(next: boolean): void {
    this.markedOnly.set(next);
    this.page.set(1);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  clearFilters(): void {
    this.query.set('');
    this.modelChip.set('all');
    this.markedOnly.set(false);
    this.page.set(1);
  }
  readonly counts = computed(() => {
    const all = this.items();
    return {
      Character: all.filter((i) => i.kind === 'Character').length,
      Prop: all.filter((i) => i.kind === 'Prop').length,
      Set: all.filter((i) => i.kind === 'Set').length,
    };
  });
  readonly propGroups = computed(() => {
    const q = this.propFilter().trim().toLowerCase();
    const props = (this.catalog()?.props ?? []).filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.hindi.includes(q));
    const groups = new Map<string, BuiltInProp[]>();
    for (const p of props) groups.set(p.group, [...(groups.get(p.group) ?? []), p]);
    return [...groups.entries()].map(([group, list]) => ({ group, list }));
  });
  readonly editingItem = computed(() => {
    const d = this.draft();
    return d?.id ? this.items().find((i) => i.id === d.id) ?? null : null;
  });

  constructor() {
    this.kit.catalog().subscribe({ next: (c) => this.catalog.set(c), error: () => this.error.set(ui('Could not load the prop catalogue.')) });
    // The project may still be loading when this page opens; load its kit once its id is known (and on a switch).
    let loadedFor: string | null = null;
    effect(() => {
      const pid = this.store.projectId();
      if (pid && pid !== loadedFor) {
        loadedFor = pid;
        untracked(() => { this.draft.set(null); this.reload(); });
      }
    });
  }

  private projectId(): string | null {
    return this.store.projectId();
  }

  reload(): void {
    const pid = this.projectId();
    if (!pid) return;
    this.loading.set(true);
    this.kit.list(pid).subscribe({
      next: (list) => { this.items.set(list); this.loading.set(false); },
      error: () => { this.loading.set(false); this.error.set(ui('Could not load the 3D Kit.')); },
    });
  }

  newItem(kind: KitKind, base?: BuiltInProp): void {
    this.tab.set(kind);
    this.draft.set({
      id: null,
      kind,
      name: base?.label ?? '',
      keywords: base ? `${base.id}, ${base.hindi}` : '',
      look: '',
      role: '',
      colors: {},
      baseProp: base?.id ?? (kind === 'Prop' ? 'lota' : ''),
      colorHex: '',
      grip: base?.grip ?? '',
      sizeMeters: 0.25,
      scale: 1,
      settings: [],
      referenceAssetIds: {},
    });
  }

  edit(item: KitItem): void {
    this.draft.set({
      id: item.id,
      kind: item.kind,
      name: item.name,
      keywords: item.keywords.join(', '),
      look: item.look ?? '',
      role: item.role ?? '',
      colors: { ...item.colors },
      baseProp: item.baseProp ?? '',
      colorHex: item.colorHex ?? '',
      grip: item.grip ?? '',
      sizeMeters: item.sizeMeters,
      scale: item.scale,
      settings: [...item.settings],
      referenceAssetIds: { ...item.referenceAssetIds },
    });
  }

  patch(change: Partial<Draft>): void {
    const d = this.draft();
    if (d) this.draft.set({ ...d, ...change });
  }

  setColor(key: keyof KitColors, value: string | null): void {
    const d = this.draft();
    if (d) this.draft.set({ ...d, colors: { ...d.colors, [key]: value || null } });
  }

  toggleSetting(name: string): void {
    const d = this.draft();
    if (!d) return;
    const has = d.settings.includes(name);
    this.patch({ settings: has ? d.settings.filter((s) => s !== name) : [...d.settings, name] });
  }

  setReference(view: string, assetId: string): void {
    const d = this.draft();
    if (!d) return;
    const refs = { ...d.referenceAssetIds };
    if (assetId) refs[view] = assetId; else delete refs[view];
    this.patch({ referenceAssetIds: refs });
  }

  referenceUrl(assetId: string | undefined): string | null {
    return assetId ? this.api.assetThumbnailUrl(assetId) : null;
  }

  private toInput(d: Draft): KitItemInput {
    return {
      kind: d.kind,
      name: d.name,
      keywords: d.keywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0),
      look: d.look || null,
      role: d.role || null,
      colors: d.colors,
      baseProp: d.kind === 'Prop' ? d.baseProp || null : null,
      colorHex: d.colorHex || null,
      grip: d.grip || null,
      sizeMeters: Number(d.sizeMeters) || 0.25,
      scale: Number(d.scale) || 1,
      settings: d.settings,
      referenceAssetIds: d.referenceAssetIds,
    };
  }

  async save(): Promise<void> {
    const d = this.draft();
    const pid = this.projectId();
    if (!d || !pid) return;
    await this.run(async () => {
      const saved = d.id
        ? await firstValueFrom(this.kit.update(d.id, this.toInput(d)))
        : await firstValueFrom(this.kit.create(pid, this.toInput(d)));
      this.upsert(saved);
      this.edit(saved);
      this.status.notify([ui('Saved "{0}" to the 3D Kit.', saved.name)]);
    });
  }

  remove(item: KitItem): void {
    this.deleteTarget.set(item);
  }

  async confirmDelete(): Promise<void> {
    const item = this.deleteTarget();
    if (!item) return;
    await this.run(async () => {
      await firstValueFrom(this.kit.remove(item.id));
      this.items.set(this.items().filter((i) => i.id !== item.id));
      if (this.draft()?.id === item.id) this.draft.set(null);
      this.deleteTarget.set(null);
    });
  }

  async uploadModel(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const d = this.draft();
    if (!file || !d?.id) return;
    await this.run(async () => {
      const saved = await firstValueFrom(this.kit.uploadModel(d.id!, file));
      this.upsert(saved);
      this.status.notify([ui('Imported {0}.', file.name)]);
    });
  }

  async removeModel(): Promise<void> {
    const d = this.draft();
    if (!d?.id) return;
    await this.run(async () => this.upsert(await firstValueFrom(this.kit.removeModel(d.id!))));
  }

  async downloadModel(item: KitItem): Promise<void> {
    await this.run(async () => this.save$(await firstValueFrom(this.kit.downloadModel(item.id)), item.modelFileName || `${item.name}.glb`));
  }

  async exportCard(item: KitItem): Promise<void> {
    await this.run(async () => this.save$(await firstValueFrom(this.kit.downloadCard(item.id)), `${item.name}.kit.json`));
  }

  async importCard(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const pid = this.projectId();
    if (!file || !pid) return;
    if (file.size > 64 * 1024) {
      this.error.set(ui('That card file is too large.'));
      return;
    }
    await this.run(async () => {
      const saved = await firstValueFrom(this.kit.importCard(pid, await file.text()));
      this.upsert(saved);
      this.tab.set(saved.kind);
      this.edit(saved);
    });
  }

  async uploadReference(view: string, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const pid = this.projectId();
    if (!file || !pid) return;
    await this.run(async () => {
      const asset = await firstValueFrom(this.api.uploadAsset(pid, file));
      this.store.refreshAssets();
      this.setReference(view, asset.id);
    });
  }

  /** The picture to read from: the front view first, then a turnaround, then any. */
  private referencePicture(): string | undefined {
    const refs = this.draft()?.referenceAssetIds ?? {};
    return refs['front'] ?? refs['360'] ?? Object.values(refs)[0];
  }

  /**
   * Fills the look, role and colours from a reference picture described by Gemini. The picture leaves this
   * machine, which the button says; the result only fills the form, for the user to adjust and save.
   */
  async describePicture(): Promise<void> {
    const pid = this.projectId();
    if (!this.draft() || !pid) return;
    const assetId = this.referencePicture();
    if (!assetId) {
      this.error.set(ui('Add a reference picture first (a full-body front view works best).'));
      return;
    }
    await this.run(async () => {
      const s = await firstValueFrom(this.kit.describePicture(pid, assetId));
      if (!s) {
        this.error.set(ui('Could not describe that picture. Try a clearer, full-body picture.'));
        return;
      }
      const cur = this.draft();
      if (!cur) return;
      const colors = Object.fromEntries(Object.entries(s.colors ?? {}).filter(([, v]) => !!v));
      this.draft.set({ ...cur, look: s.look, role: s.role ?? cur.role, colors: { ...cur.colors, ...colors } });
      this.status.notify([ui('Look, role and colours filled in from the picture. Check them, then save.')]);
    });
  }

  /** Fills the colours from a reference picture (front view first), leaving the user to adjust them. */
  async readColors(): Promise<void> {
    const d = this.draft();
    const pid = this.projectId();
    if (!d || !pid) return;
    const assetId = d.referenceAssetIds['front'] ?? d.referenceAssetIds['360'] ?? Object.values(d.referenceAssetIds)[0];
    if (!assetId) {
      this.error.set(ui('Add a reference picture first (a full-body front view works best).'));
      return;
    }
    await this.run(async () => {
      const colors = await firstValueFrom(this.kit.readColors(pid, assetId));
      if (!colors) {
        this.error.set(ui('Could not read colours from that picture.'));
        return;
      }
      const cur = this.draft();
      if (cur) this.draft.set({ ...cur, colors: { ...cur.colors, ...Object.fromEntries(Object.entries(colors).filter(([, v]) => !!v)) } });
      this.status.notify([ui('Colours read from the picture. Adjust any that look off, then save.')]);
    });
  }

  async generate(): Promise<void> {
    const pid = this.projectId();
    if (!pid) return;
    await this.run(async () => {
      const created = await firstValueFrom(this.kit.generate(pid, this.generateScript(), this.generateProps()));
      this.items.set([...this.items(), ...created]);
      this.showGenerate.set(false);
      this.status.notify([created.length ? ui('Added {0} item(s) from the script.', created.length) : ui('Everyone in that script already has a kit entry.')]);
    });
  }

  propLabel(id: string | null | undefined): string {
    return this.catalog()?.props.find((p) => p.id === id)?.label ?? id ?? '';
  }

  scriptTag(item: KitItem): string {
    return `(prop: ${item.keywords[0] ?? item.name})`;
  }

  formatSize(bytes: number): string {
    return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  private upsert(item: KitItem): void {
    const list = this.items();
    const i = list.findIndex((x) => x.id === item.id);
    this.items.set(i >= 0 ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);
  }

  private save$(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name.replace(/[\\/:*?"<>|]+/g, '-');
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await work();
    } catch (e: unknown) {
      this.error.set(e instanceof ApiFailure ? (e.hint ? `${e.message} ${e.hint}` : e.message) : ui('That did not work. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
