import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MlStudioService } from '../../core/services/ml-studio.service';
import { StatusService } from '../../core/services/status.service';
import { MlStudioComponent } from './ml-studio.component';

describe('MlStudioComponent', () => {
  const mockMl = {
    overview: vi.fn(),
    train: vi.fn(),
    predictYouTube: vi.fn(),
    predictEmotion: vi.fn(),
    submitEmotionFeedback: vi.fn(),
    listFeedback: vi.fn(),
    deleteFeedback: vi.fn(),
    recommendSemantic: vi.fn(),
    predictHighlights: vi.fn(),
    aiRouting: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockMl.overview.mockReturnValue(
      of({
        runsLocally: true,
        totalModels: 5,
        totalFeedbackSamples: 2,
        refreshedAtUtc: '2026-12-06T14:00:00Z',
        models: [
          {
            modelKey: 'youtube-performance-ridge',
            displayName: 'YouTube Performance & Schedule Predictor',
            algorithm: 'L2 Ridge Regression',
            status: 'Channel-Trained',
            sampleCount: 18,
            userFeedbackCount: 0,
            primaryMetricName: 'R²',
            primaryMetricValue: 0.84,
            secondaryMetricName: 'MAE (log-views)',
            secondaryMetricValue: 0.31,
            trainedAtUtc: '2026-12-06T14:00:00Z',
            description: 'Scores candidate titles.',
          },
        ],
        channels: [{ channelId: 'ch1', channelTitle: 'Comedy Hub', videoCount: 18 }],
        projects: [{ id: 'p1', name: 'Exam Comedy' }],
      }),
    );
    mockMl.listFeedback.mockReturnValue(of([]));
    mockMl.aiRouting.mockReturnValue(
      of({ windowDays: 30, observedCalls: 42, capabilities: [], computedAtUtc: '2026-12-06T14:00:00Z' }),
    );
    mockMl.predictYouTube.mockReturnValue(
      of({
        channelId: 'ch1',
        channelTitle: 'Comedy Hub',
        trainingSampleCount: 18,
        modelR2: 0.84,
        modelMae: 0.31,
        blendWeightChannel: 0.6,
        rankedCandidates: [
          {
            title: 'Why Exam Jugaad Fails?!',
            score: 86.4,
            tier: 'Viral Potential',
            estimatedViews: 19200,
            channelBaselineViews: 9000,
            confidence: 'Medium',
            topFactors: [],
            suggestions: [],
          },
        ],
        bestScheduleSlots: [],
        trainedAtUtc: '2026-12-06T14:00:00Z',
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MlStudioService, useValue: mockMl },
        { provide: StatusService, useValue: { notify: vi.fn() } },
      ],
    });
  });

  it('loads the local ML overview and renders model cards', () => {
    const fixture = TestBed.createComponent(MlStudioComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Machine Learning Studio');
    expect(text).toContain('YouTube Performance & Schedule Predictor');
    expect(mockMl.overview).toHaveBeenCalledTimes(1);
  });

  it('scores candidate YouTube titles when switching to YouTube tab and submitting', () => {
    const fixture = TestBed.createComponent(MlStudioComponent);
    fixture.detectChanges();

    fixture.componentInstance.setTab('youtube');
    fixture.componentInstance.runYouTubePrediction();
    fixture.detectChanges();

    expect(mockMl.predictYouTube).toHaveBeenCalledTimes(1);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Why Exam Jugaad Fails?!');
    expect(text).toContain('ML Winner');
  });
});
