import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiFailure } from '../../core/interceptors/api-error.interceptor';
import { CanonFact, StudioVaultService, VaultCharacterDto, VaultDesignOptions } from '../../core/services/studio-vault.service';
import {
  DESIGN_LIMITS, DesignDraft, EMPTY_DRAFT, TRAIT_MIDDLE, TRAIT_STEP, draftProblem, factsByBasis, fromDraft, mannerOf, nudgeTrait,
  setTrait, sourceOf, toDraft, voiceGroups, voiceKey, voiceLabel,
} from './character-design';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, liveT } from '../../core/i18n/live.i18n';

/**
 * The Creative Vault's design sheet: who a character is (personality, how they move and speak, colours, what they
 * carry, lines they are known for), the voice Story Agent always speaks them in, and, for a deity, the iconography
 * they must carry, each attribute marked as stated in a scripture or as later tradition.
 */
@Component({
  selector: 'app-design-sheet',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './design-sheet.component.html',
  styleUrl: './design-sheet.component.css',
})
export class DesignSheetComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly vault = inject(StudioVaultService);

  readonly characters = input.required<readonly VaultCharacterDto[]>();
  readonly saved = output<VaultCharacterDto>();

  readonly limits = DESIGN_LIMITS;
  readonly options = signal<VaultDesignOptions | null>(null);
  readonly characterId = signal<string | null>(null);
  readonly draft = signal<DesignDraft>({ ...EMPTY_DRAFT, palette: [], traits: {} });
  readonly traitStep = TRAIT_STEP;
  readonly traitList = computed(() => this.options()?.traits ?? []);
  /** What Story Agent will tell the speech engine about how they speak. */
  readonly manner = computed(() => mannerOf(this.draft().traits, this.traitList(), this.draft().speakingStyle));
  private readonly savedDraft = signal<string>(JSON.stringify(EMPTY_DRAFT));
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly character = computed(() => this.characters().find((c) => c.id === this.characterId()) ?? null);
  readonly deity = computed(() => this.options()?.canon.find((d) => d.id === this.draft().canonId) ?? null);
  readonly facts = computed(() => factsByBasis(this.deity()));
  readonly groups = computed(() => voiceGroups(this.options()?.speechVoices ?? []));
  readonly problem = computed(() => draftProblem(this.draft()));
  readonly isDirty = computed(() => JSON.stringify(this.draft()) !== this.savedDraft());
  readonly voiceKey = voiceKey;
  readonly voiceLabel = voiceLabel;

  constructor() {
    void this.loadOptions();
    effect(() => {
      const list = this.characters();
      untracked(() => {
        if (!list.some((c) => c.id === this.characterId())) this.characterId.set(list[0]?.id ?? null);
      });
    });
    // Switching character loads their sheet.
    effect(() => {
      const c = this.character();
      untracked(() => this.load(c));
    });
  }

  private async loadOptions(): Promise<void> {
    try {
      this.options.set(await firstValueFrom(this.vault.designOptions()));
    } catch (e) {
      this.error.set(e instanceof ApiFailure ? e.message : liveT('studio.live.designChoicesCouldNotLoaded'));
    }
  }

  private load(c: VaultCharacterDto | null): void {
    const d = toDraft(c?.design);
    this.draft.set(d);
    this.savedDraft.set(JSON.stringify(d));
    this.notice.set(null);
    this.error.set(null);
  }

  /** The character's picture, signed for the media server (the raw URL is relative and unsigned). */
  pictureOf(c: VaultCharacterDto): string | null {
    return this.vault.assetUrl(c.closedMouthUrl);
  }

  pick(id: string): void {
    this.characterId.set(id);
  }

  set<K extends keyof DesignDraft>(key: K, value: DesignDraft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  traitValue(id: string): number {
    return this.draft().traits[id] ?? TRAIT_MIDDLE;
  }

  nudge(id: string, by: number): void {
    this.draft.update((d) => ({ ...d, traits: nudgeTrait(d.traits, id, by) }));
  }

  setTraitValue(id: string, value: number | string): void {
    this.draft.update((d) => ({ ...d, traits: setTrait(d.traits, id, Number(value)) }));
  }

  setColour(i: number, value: string): void {
    this.draft.update((d) => ({ ...d, palette: d.palette.map((c, j) => (j === i ? value : c)) }));
  }

  addColour(): void {
    if (this.draft().palette.length >= DESIGN_LIMITS.colours) return;
    this.draft.update((d) => ({ ...d, palette: [...d.palette, '#c8a24a'] }));
  }

  removeColour(i: number): void {
    this.draft.update((d) => ({ ...d, palette: d.palette.filter((_, j) => j !== i) }));
  }

  /** Takes the deity's way of moving; the voice effect is given by the server on save, if none was picked yet. */
  useDeityMovement(): void {
    const d = this.deity();
    if (d) this.set('movementStyle', d.movementStyle);
  }

  source(f: CanonFact): string {
    return sourceOf(f, this.options()?.textTitles);
  }

  async save(): Promise<void> {
    const c = this.character();
    if (!c || this.busy() || this.problem()) return;
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const updated = await firstValueFrom(this.vault.saveDesign(c.id, fromDraft(this.draft())));
      this.saved.emit(updated);
      const d = toDraft(updated.design);
      this.draft.set(d);
      this.savedDraft.set(JSON.stringify(d));
      this.notice.set(liveT('studio.live.savedP0SDesign', { p0: updated.name }));
    } catch (e) {
      this.error.set(e instanceof ApiFailure ? e.message : liveT('studio.live.designCouldNotSaved'));
    } finally {
      this.busy.set(false);
    }
  }

  revert(): void {
    this.load(this.character());
  }
}
