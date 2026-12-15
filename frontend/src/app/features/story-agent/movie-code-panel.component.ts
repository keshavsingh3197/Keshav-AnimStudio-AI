import { Component, computed, input, output, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { copyText, downloadText } from '../../core/utils/clipboard';
import type { MovieStyle } from './comedy-script';
import {
  BriefConfig, DEFAULT_FIXES, DETAIL_LEVELS, Detail, FixId, analyseScript, beatSheet, beatsCsv, beatsText, buildBrief, castLinesOf, characterTracks,
  cleanReply, clock, joinParts, repairScript,
} from './movie-code';
import { readTemplate } from './template-media';
import { LocaleService } from '../../core/services/locale.service';
import { storyLookup, storyText } from '../../core/i18n/story.i18n';

type Tab = 'brief' | 'paste' | 'check' | 'seconds';

/** The lengths to pick with one click, seconds. */
const QUICK_LENGTHS: readonly { label: string; seconds: number }[] = [
  { label: '30 s', seconds: 30 }, { label: '1 min', seconds: 60 }, { label: '3 min', seconds: 180 },
  { label: '5 min', seconds: 300 }, { label: '10 min', seconds: 600 },
];

/**
 * Movie code: the script as code, second by second. Four tabs: a brief to paste into any AI tool (your settings, the
 * rules, the whole format), a place to paste the tool's answer (its chat is taken off; it replaces your script or is added
 * to it), a checker that finds empty seconds, lines on top of each other and wrong lengths (with fixes), and the movie
 * second by second and character by character. The engine is movie-code.ts.
 */
@Component({
  selector: 'app-movie-code',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './movie-code-panel.component.html',
  styleUrl: './movie-code-panel.component.css',
})
export class MovieCodePanelComponent {
  private readonly i18n = inject(LocaleService);
  /** UI text in the visitor's language; `{0}`-style slots are filled from `args`. */
  protected t(key: string, args?: readonly unknown[]): string {
    return storyText(this.i18n.t(key, '') || storyLookup(key, this.i18n.locale()), args);
  }

  /** The script as it is in the script box now. */
  readonly script = input.required<string>();
  /** The page's style and format, to start from. */
  readonly movieStyle = input<MovieStyle>('3d');
  readonly movieFormat = input<'Wide' | 'Vertical'>('Wide');
  /** The movie is being made, played or recorded: the script can't be replaced now. */
  readonly busy = input(false);
  /** The page's Action boost switch: long actions are cut into beats by the movie itself. */
  readonly actionBoost = input(true);
  /** A repaired script, to put in the script box. */
  readonly apply = output<string>();

  readonly tab = signal<Tab>('brief');
  readonly status = signal('');

  // The brief.
  readonly idea = signal('');
  readonly language = signal('Hindi');
  readonly styleChoice = signal<MovieStyle | null>(null);
  readonly formatChoice = signal<'Wide' | 'Vertical' | null>(null);
  readonly seconds = signal<number | null>(180);
  readonly scenes = signal<number | null>(null);
  readonly detail = signal<Detail>('second');
  readonly castMode = signal<'invent' | 'script' | 'custom'>('invent');
  readonly castText = signal('');
  readonly video = signal('');
  readonly extra = signal('');
  readonly mode = signal<'write' | 'improve'>('write');
  readonly previewOpen = signal(false);

  // The AI tool's answer.
  readonly answer = signal('');

  // The checker.
  readonly target = signal<number | null>(null);
  readonly holdPose = signal(false);
  readonly writeAll = signal(false);
  readonly showAll = signal(false);
  readonly changes = signal<readonly string[]>([]);
  private readonly before = signal<string | null>(null);

  // Second by second.
  readonly view = signal<'seconds' | 'characters'>('seconds');
  readonly beatLimit = signal(60);

  readonly lengths = QUICK_LENGTHS;
  readonly levels = DETAIL_LEVELS;
  readonly languages = ['Hindi', 'Hinglish', 'English', 'Marathi', 'Punjabi', 'Bengali', 'Tamil', 'Telugu', 'Gujarati', 'Spanish'];
  readonly clock = clock;

  /** A downloaded template pasted into the script box: it is checked, but only changed by Make the movie. */
  readonly isTemplate = computed(() => readTemplate(this.script()).template);
  /** The script itself (the template's script when a whole template is pasted). */
  readonly work = computed(() => {
    const t = readTemplate(this.script());
    return t.template ? t.script : this.script();
  });
  readonly hasScript = computed(() => this.work().trim().length > 0);
  readonly castCount = computed(() => castLinesOf(this.work()).length);
  readonly styleNow = computed(() => this.styleChoice() ?? this.movieStyle());
  readonly formatNow = computed(() => this.formatChoice() ?? this.movieFormat());
  readonly level = computed(() => DETAIL_LEVELS.find((d) => d.id === this.detail()) ?? DETAIL_LEVELS[0]);
  readonly config = computed<BriefConfig>(() => ({
    idea: this.idea(), language: this.language(), style: this.styleNow(), format: this.formatNow(), seconds: this.seconds(),
    scenes: this.scenes(), detail: this.detail(), cast: this.castMode(), castText: this.castText(), video: this.video(),
    extra: this.extra(), mode: this.mode(), script: this.work(),
  }));

  readonly report = computed(() => analyseScript(this.work(), { targetSeconds: this.target(), maxHold: this.level().hold, actionBoost: this.actionBoost() }));
  readonly problems = computed(() => this.report().issues.filter((i) => i.level !== 'info'));
  readonly notes = computed(() => this.report().issues.filter((i) => i.level === 'info'));
  readonly shownProblems = computed(() => (this.showAll() ? this.problems() : this.problems().slice(0, 25)));
  readonly fixes = computed<readonly FixId[]>(() => [
    ...DEFAULT_FIXES, ...(this.holdPose() ? (['close-gaps'] as const) : []), ...(this.writeAll() ? (['time-all'] as const) : []),
  ]);
  readonly fixable = computed(() => this.report().issues.filter((i) => i.fix && this.fixes().includes(i.fix)).length);
  readonly gapCount = computed(() => this.report().issues.filter((i) => i.fix === 'close-gaps').length);
  readonly untimedCount = computed(() => this.report().issues.filter((i) => i.fix === 'time-all').length);

  /** The answer pasted: its script with the chat taken off, and what the checker says about that script. */
  readonly cleaned = computed(() => cleanReply(this.answer()));
  readonly answerReport = computed(() => analyseScript(this.cleaned().script, { targetSeconds: this.target(), maxHold: this.level().hold, actionBoost: this.actionBoost() }));
  readonly answerProblems = computed(() => this.answerReport().issues.filter((i) => i.level !== 'info'));
  /** The script box can take the answer now (not while the movie is made, nor when it holds a whole template). */
  readonly canPaste = computed(() => !this.busy() && !this.isTemplate() && this.cleaned().script.length > 0);

  readonly briefText = computed(() => buildBrief(this.config(), this.config().mode === 'improve' ? this.report().issues : []));

  readonly beats = computed(() => beatSheet(this.work(), { actionBoost: this.actionBoost() }));
  readonly shownBeats = computed(() => this.beats().slice(0, this.beatLimit()));
  readonly tracks = computed(() => characterTracks(this.work(), { actionBoost: this.actionBoost() }));

  /** Opens a tab; what the last action said is not about this one. */
  show(tab: Tab): void {
    this.status.set('');
    this.tab.set(tab);
  }

  setSeconds(value: unknown): void {
    const n = Math.round(Number(value));
    this.seconds.set(Number.isFinite(n) && n > 0 ? Math.min(3600, n) : null);
  }

  setScenes(value: unknown): void {
    const n = Math.round(Number(value));
    this.scenes.set(Number.isFinite(n) && n > 0 ? Math.min(60, n) : null);
  }

  setTarget(value: unknown): void {
    const n = Math.round(Number(value));
    this.target.set(Number.isFinite(n) && n > 0 ? Math.min(3600, n) : null);
  }

  async copyBrief(): Promise<void> {
    const ok = await copyText(this.briefText());
    this.status.set(ok
      ? this.t('studio.movieCodePanel.the_brief_is_copied_paste_it')
      : this.t('studio.movieCodePanel.could_not_copy_here_use_download'));
  }

  downloadBrief(): void {
    downloadText('AnimStudio movie code brief.txt', this.briefText(), 'text/plain;charset=utf-8');
    this.status.set(this.t('studio.movieCodePanel.the_brief_is_downloaded_give_the'));
  }

  /** The brief that asks an AI tool to repair this script, with what the checker found. */
  async copyFixBrief(): Promise<void> {
    const text = buildBrief({ ...this.config(), mode: 'improve' }, this.report().issues);
    const ok = await copyText(text);
    this.status.set(ok
      ? this.t('studio.movieCodePanel.a_repair_brief_is_copied_your')
      : this.t('studio.movieCodePanel.could_not_copy_here'));
  }

  /** Fills the answer box from the clipboard (the browser may ask first; Ctrl+V in the box always works). */
  async pasteFromClipboard(): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) this.answer.set(text);
      else this.status.set(this.t('studio.movieCodePanel.the_clipboard_is_empty_copy_the'));
    } catch {
      this.status.set(this.t('studio.movieCodePanel.this_browser_did_not_let_the'));
    }
  }

  /** The answer becomes the script (the old one can be put back). */
  useAnswer(): void {
    if (!this.canPaste()) return;
    this.takeAnswer(this.cleaned().script, 'Your script is now the AI tool\'s answer.');
  }

  /** The answer's scenes go after the scenes already in the script (the next part, after "continue"). */
  addAnswer(): void {
    if (!this.canPaste() || !this.hasScript()) return;
    this.takeAnswer(joinParts(this.work(), this.cleaned().script), 'The AI tool\'s scenes are added after your scenes.');
  }

  private takeAnswer(script: string, said: string): void {
    this.before.set(this.script());
    this.changes.set([]);
    this.apply.emit(script);
    this.answer.set('');
    this.tab.set('check');
    this.status.set(this.t('studio.movieCodePanel.it_is_checked_below_put_my', [said]));
  }

  /** Makes the fixes that are switched on, and hands the new script to the page. */
  fix(): void {
    if (this.busy() || this.isTemplate() || !this.hasScript()) return;
    const result = repairScript(this.script(), { fixes: this.fixes(), targetSeconds: this.target(), maxHold: this.level().hold });
    this.changes.set(result.changes);
    if (!result.changes.length) {
      this.status.set(this.t('studio.movieCodePanel.nothing_here_can_be_fixed_by'));
      return;
    }
    this.before.set(this.script());
    this.apply.emit(result.script);
    this.status.set(this.t('studio.movieCodePanel.fixed_written_into_your_script', [result.changes.length, result.changes.length === 1 ? 'change' : 'changes']));
  }

  get canUndo(): boolean {
    return this.before() !== null;
  }

  undo(): void {
    const was = this.before();
    if (was === null || this.busy()) return;
    this.before.set(null);
    this.changes.set([]);
    this.apply.emit(was);
    this.status.set(this.t('studio.movieCodePanel.your_script_is_back_as_it'));
  }

  async copyBeats(kind: 'text' | 'csv'): Promise<void> {
    const beats = this.beats();
    const ok = await copyText(kind === 'csv' ? beatsCsv(beats) : beatsText(beats));
    this.status.set(ok ? this.t('studio.movieCodePanel.the_seconds_are_copied_as', [beats.length, kind === 'csv' ? 'CSV' : 'text']) : this.t('studio.movieCodePanel.could_not_copy_here'));
  }

  downloadBeats(): void {
    downloadText('AnimStudio second by second.csv', beatsCsv(this.beats()));
    this.status.set(this.t('studio.movieCodePanel.the_second_by_second_sheet_is'));
  }

  /** Where a stretch sits on a scene's bar, as a share of its length (0–100). */
  pct(value: number, length: number): number {
    return length > 0 ? Math.max(0, Math.min(100, (value / length) * 100)) : 0;
  }

  /** The same colour for the same speaker on every bar. */
  hue(name: string): string {
    if (name === 'Narrator') return 'hsl(220 10% 62%)';
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 360;
    return `hsl(${h} 62% 58%)`;
  }

  levelIcon(level: 'error' | 'warn' | 'info'): string {
    return level === 'error' ? '⛔' : level === 'warn' ? '⚠️' : 'ℹ️';
  }
}
