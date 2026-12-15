import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  AiRoutingBanditReport,
  HighlightCandidate,
  MlEmotionLineResult,
  MlFeedbackSample,
  MlOverview,
  SemanticRecommendation,
  YouTubeMlPredictionReport,
} from '../../core/models/ml.models';
import { MlStudioService } from '../../core/services/ml-studio.service';
import { StatusService } from '../../core/services/status.service';
import { LoadingStateComponent } from '../../shared/loading-state.component';
import { AiLabNavComponent } from '../../shared/ui/ai-lab-nav.component';
import { UiEmptyStateComponent } from '../../shared/ui/empty-state.component';
import { UiMarkButtonComponent } from '../../shared/ui/mark-button.component';
import { UiPaginationComponent } from '../../shared/ui/pagination.component';
import { ChannelStyleComponent } from './channel-style.component';

import { LocaleService } from '../../core/services/locale.service';
import { liveTx, LiveDatePipe, LiveNumberPipe, liveT } from '../../core/i18n/live.i18n';

type MlTab = 'overview' | 'style' | 'youtube' | 'semantic' | 'emotion' | 'highlights';

const EMOTION_LABELS: readonly string[] = [
  'excited',
  'funny',
  'shocked',
  'angry',
  'sad',
  'devotional',
  'calm',
];

const SEMANTIC_TYPES: readonly { id: string; label: string }[] = [
  { id: 'all', label: 'All Studio' },
  { id: 'Effect', label: 'Effects & Memes' },
  { id: 'VaultCharacter', label: 'Vault Cast' },
  { id: 'VaultBackground', label: 'Backgrounds' },
  { id: 'Song', label: 'Songs' },
  { id: 'Project', label: 'Projects' },
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const HOUR_BLOCKS = [0, 4, 8, 12, 16, 20] as const;

@Component({
  selector: 'app-ml-studio',
  imports: [LiveDatePipe, LiveNumberPipe, 
    FormsModule,
    RouterLink,
    AiLabNavComponent,
    LoadingStateComponent,
    UiEmptyStateComponent,
    UiPaginationComponent,
    UiMarkButtonComponent,
    ChannelStyleComponent,
  ],
  templateUrl: './ml-studio.component.html',
  styleUrls: ['./ml-studio.component.css'],
})
export class MlStudioComponent {
  /** UI text in the visitor's language (hi/en). */
  protected readonly tx = liveTx(inject(LocaleService));
  private readonly ml = inject(MlStudioService);
  private readonly status = inject(StatusService);

  readonly emotions = EMOTION_LABELS;
  readonly semanticTypes = SEMANTIC_TYPES;
  readonly days = DAYS;
  readonly hourBlocks = HOUR_BLOCKS;

  readonly activeTab = signal<MlTab>('overview');
  readonly overview = signal<MlOverview | null>(null);
  readonly loadingOverview = signal(true);
  readonly trainingModelKey = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  // --- YouTube Predictor state ---
  ytChannelId = '';
  ytTitlesText =
    'Why 99% of Exam Jugaad Fails! 😂 | Hostel Comedy\nExam Hall Comedy Video\nSTOP Scrolling! Watch This Crazy Classroom Twist?! 🤯';
  ytTagsText = 'comedy, shorts, exam, hindi comedy, animation, funny';
  ytDurationSeconds = 45;
  readonly ytLoading = signal(false);
  readonly ytReport = signal<YouTubeMlPredictionReport | null>(null);

  readonly scheduleMatrix = computed(() => {
    const report = this.ytReport();
    if (!report) return new Map<string, { score: number; count: number; windowLabel: string }>();
    const map = new Map<string, { score: number; count: number; windowLabel: string }>();
    for (const slot of report.bestScheduleSlots) {
      map.set(`${slot.dayOfWeek}:${slot.hourBucketStart}`, {
        score: slot.score,
        count: slot.sampleCount,
        windowLabel: slot.windowLabel,
      });
    }
    return map;
  });

  // --- Semantic Recommender state ---
  semanticQuery = '';
  readonly semanticTypeFilter = signal('all');
  readonly semanticLoading = signal(false);
  readonly semanticResults = signal<SemanticRecommendation[]>([]);
  readonly semanticSearched = signal(false);
  readonly semanticPage = signal(1);
  readonly semanticPageSize = 9;

  readonly pagedSemantic = computed(() => {
    const list = this.semanticResults();
    const totalPages = Math.max(1, Math.ceil(list.length / this.semanticPageSize));
    const page = Math.min(Math.max(1, this.semanticPage()), totalPages);
    return list.slice((page - 1) * this.semanticPageSize, page * this.semanticPageSize);
  });

  // --- Emotion & Active Learning state ---
  emotionProjectId = '';
  emotionScriptText =
    'Wait what?! Did he really forget his own roll number in the exam hall?!\nBhai exam me pen chalna band ho gaya, ab sirf bhagwan bharose haha!\nॐ नमः शिवाय। भगवान शिव की कृपा से जीवन में शांति आती है।\nEnough is enough! Stop wasting my time with excuses!';
  readonly emotionLoading = signal(false);
  readonly emotionResults = signal<MlEmotionLineResult[]>([]);
  readonly feedbackList = signal<MlFeedbackSample[]>([]);
  readonly savingFeedbackIdx = signal<number | null>(null);
  readonly feedbackPage = signal(1);
  readonly feedbackPageSize = 8;

  readonly pagedFeedback = computed(() => {
    const list = this.feedbackList();
    const totalPages = Math.max(1, Math.ceil(list.length / this.feedbackPageSize));
    const page = Math.min(Math.max(1, this.feedbackPage()), totalPages);
    return list.slice((page - 1) * this.feedbackPageSize, page * this.feedbackPageSize);
  });

  // --- Highlights & AI Bandit state ---
  highlightProjectId = '';
  highlightScriptText =
    'Wait! Have you ever wondered why your last-minute exam plan always backfires?\n\nHe studied all night, drank three cups of chai, and walked into the wrong classroom haha!\n\nThen the professor looked at his paper and froze — OMG, he actually solved the bonus question nobody else could!';
  readonly highlightLoading = signal(false);
  readonly highlights = signal<HighlightCandidate[]>([]);
  readonly highlightRan = signal(false);

  readonly banditLoading = signal(false);
  readonly banditReport = signal<AiRoutingBanditReport | null>(null);

  constructor() {
    this.loadOverview();
    this.loadFeedback();
    this.loadBandit();
  }

  setTab(tab: MlTab): void {
    this.activeTab.set(tab);
    if (tab === 'highlights' && !this.banditReport() && !this.banditLoading()) {
      this.loadBandit();
    }
  }

  loadOverview(): void {
    this.loadingOverview.set(true);
    this.error.set(null);
    this.ml.overview().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loadingOverview.set(false);
      },
      error: (err: unknown) => {
        this.loadingOverview.set(false);
        this.error.set(this.messageOf(err, liveT('studio.live.couldNotLoadMachineLearning')));
      },
    });
  }

  retrain(modelKey?: string): void {
    this.trainingModelKey.set(modelKey ?? '__all__');
    this.error.set(null);
    this.ml.train(modelKey ?? null).subscribe({
      next: (data) => {
        this.overview.set(data);
        this.trainingModelKey.set(null);
        this.status.notify([
          modelKey ? liveT('studio.live.retrainedP0LatestStudioData', { p0: modelKey }) : liveT('studio.live.retrainedAll5LocalMl'),
        ]);
        if (this.activeTab() === 'highlights') this.loadBandit();
      },
      error: (err: unknown) => {
        this.trainingModelKey.set(null);
        this.error.set(this.messageOf(err, liveT('studio.live.modelRetrainingFailed')));
      },
    });
  }

  runYouTubePrediction(): void {
    const candidateTitles = this.ytTitlesText
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    if (candidateTitles.length === 0) {
      this.error.set(liveT('studio.live.enterLeastOneCandidateTitle'));
      return;
    }

    const tags = this.ytTagsText
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    this.ytLoading.set(true);
    this.error.set(null);
    this.ml
      .predictYouTube({
        channelId: this.ytChannelId || null,
        candidateTitles,
        tags,
        durationSeconds: Number(this.ytDurationSeconds) || 45,
      })
      .subscribe({
        next: (report) => {
          this.ytReport.set(report);
          this.ytLoading.set(false);
        },
        error: (err: unknown) => {
          this.ytLoading.set(false);
          this.error.set(this.messageOf(err, liveT('studio.live.couldNotScoreTitles')));
        },
      });
  }

  runSemanticSearch(preset?: string): void {
    if (preset !== undefined) this.semanticQuery = preset;
    const q = this.semanticQuery.trim();
    if (!q) return;

    this.semanticLoading.set(true);
    this.semanticSearched.set(true);
    this.semanticPage.set(1);
    this.error.set(null);

    const filter = this.semanticTypeFilter();
    this.ml
      .recommendSemantic({
        query: q,
        itemTypes: filter === 'all' ? undefined : [filter],
        topK: 36,
      })
      .subscribe({
        next: (list) => {
          this.semanticResults.set(list);
          this.semanticLoading.set(false);
        },
        error: (err: unknown) => {
          this.semanticLoading.set(false);
          this.error.set(this.messageOf(err, liveT('studio.live.semanticSearchFailed')));
        },
      });
  }

  setSemanticType(typeId: string): void {
    this.semanticTypeFilter.set(typeId);
    if (this.semanticQuery.trim()) this.runSemanticSearch();
  }

  runEmotionClassify(): void {
    const projectId = this.emotionProjectId.trim();
    const lines = this.emotionScriptText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (!projectId && lines.length === 0) {
      this.error.set(liveT('studio.live.selectProjectPasteDialogueLines'));
      return;
    }

    this.emotionLoading.set(true);
    this.error.set(null);
    this.ml
      .predictEmotion(projectId ? { projectId } : { lines })
      .subscribe({
        next: (rows) => {
          this.emotionResults.set(rows);
          this.emotionLoading.set(false);
        },
        error: (err: unknown) => {
          this.emotionLoading.set(false);
          this.error.set(this.messageOf(err, liveT('studio.live.emotionClassificationFailed')));
        },
      });
  }

  teachEmotion(row: MlEmotionLineResult, correctedLabel: string): void {
    this.savingFeedbackIdx.set(row.index);
    this.error.set(null);
    this.ml
      .submitEmotionFeedback({
        text: row.prediction.text,
        predictedLabel: row.prediction.emotion,
        correctedLabel,
        originalConfidence: row.prediction.confidence,
      })
      .subscribe({
        next: (saved) => {
          this.savingFeedbackIdx.set(null);
          this.feedbackList.update((list) => [saved, ...list]);
          this.status.notify([liveT('studio.live.modelUpdatedTaughtP0Line', { p0: correctedLabel, p1: row.index })]);
          this.runEmotionClassify();
          this.loadOverview();
        },
        error: (err: unknown) => {
          this.savingFeedbackIdx.set(null);
          this.error.set(this.messageOf(err, liveT('studio.live.couldNotSaveActiveLearning')));
        },
      });
  }

  loadFeedback(): void {
    this.ml.listFeedback('emotion-classifier-nb', 100).subscribe({
      next: (rows) => this.feedbackList.set(rows),
      error: () => {
        /* optional secondary list */
      },
    });
  }

  deleteFeedback(id: string): void {
    this.ml.deleteFeedback(id).subscribe({
      next: () => {
        this.feedbackList.update((list) => list.filter((f) => f.id !== id));
        this.status.notify([liveT('studio.live.removedFeedbackSampleTrainingSet')]);
        this.loadOverview();
      },
      error: (err: unknown) => this.error.set(this.messageOf(err, liveT('studio.live.couldNotRemoveFeedbackSample'))),
    });
  }

  runHighlightScoring(): void {
    const projectId = this.highlightProjectId.trim();
    const rawScript = this.highlightScriptText.trim();
    if (!projectId && !rawScript) {
      this.error.set(liveT('studio.live.pickProjectPasteScriptScore'));
      return;
    }

    this.highlightLoading.set(true);
    this.highlightRan.set(true);
    this.error.set(null);
    this.ml
      .predictHighlights(projectId ? { projectId, topK: 8 } : { rawScript, topK: 8 })
      .subscribe({
        next: (list) => {
          this.highlights.set(list);
          this.highlightLoading.set(false);
        },
        error: (err: unknown) => {
          this.highlightLoading.set(false);
          this.error.set(this.messageOf(err, liveT('studio.live.highlightScoringFailed')));
        },
      });
  }

  loadBandit(): void {
    this.banditLoading.set(true);
    this.ml.aiRouting().subscribe({
      next: (report) => {
        this.banditReport.set(report);
        this.banditLoading.set(false);
      },
      error: () => {
        this.banditLoading.set(false);
      },
    });
  }

  slotCell(dow: number, hourBlock: number): { score: number; count: number; windowLabel: string } | null {
    return this.scheduleMatrix().get(`${dow}:${hourBlock}`) ?? null;
  }

  heatLevel(score: number): 'high' | 'mid' | 'low' {
    if (score >= 66) return 'high';
    if (score >= 52) return 'mid';
    return 'low';
  }

  emotionEmoji(emotion: string): string {
    switch (emotion) {
      case 'excited': return '🔥';
      case 'funny': return '😂';
      case 'shocked': return '😱';
      case 'angry': return '😠';
      case 'sad': return '😢';
      case 'devotional': return '🙏';
      default: return '😌';
    }
  }

  itemTypeLabel(type: string): string {
    switch (type) {
      case 'Effect': return liveT('studio.live.effectMeme');
      case 'VaultCharacter': return liveT('studio.live.vaultCast');
      case 'VaultBackground': return liveT('studio.live.background');
      case 'Song': return liveT('studio.live.song');
      case 'Project': return liveT('studio.live.project');
      default: return type;
    }
  }

  scoreTone(score: number): 'ok' | 'brand' | 'warn' | 'err' {
    if (score >= 80) return 'ok';
    if (score >= 64) return 'brand';
    if (score >= 48) return 'warn';
    return 'err';
  }

  private messageOf(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) return err.message;
    return fallback;
  }
}
