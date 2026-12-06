export interface MlModelCard {
  modelKey: string;
  displayName: string;
  algorithm: string;
  status: string;
  sampleCount: number;
  userFeedbackCount: number;
  primaryMetricName: string;
  primaryMetricValue: number;
  secondaryMetricName: string | null;
  secondaryMetricValue: number | null;
  trainedAtUtc: string;
  description: string;
}

export interface MlChannelOption {
  channelId: string;
  channelTitle: string;
  videoCount: number;
}

export interface MlProjectOption {
  id: string;
  name: string;
}

export interface MlOverview {
  runsLocally: boolean;
  totalModels: number;
  totalFeedbackSamples: number;
  refreshedAtUtc: string;
  models: MlModelCard[];
  channels: MlChannelOption[];
  projects: MlProjectOption[];
}

export interface YouTubeMlFeatureImpact {
  feature: string;
  label: string;
  impact: number;
  direction: 'positive' | 'negative' | string;
}

export interface YouTubeTitleScoreResult {
  title: string;
  score: number;
  tier: string;
  estimatedViews: number;
  channelBaselineViews: number;
  confidence: string;
  topFactors: YouTubeMlFeatureImpact[];
  suggestions: string[];
}

export interface YouTubeScheduleSlot {
  dayOfWeek: number;
  dayName: string;
  hourBucketStart: number;
  windowLabel: string;
  score: number;
  sampleCount: number;
}

export interface YouTubeMlPredictionReport {
  channelId: string | null;
  channelTitle: string | null;
  trainingSampleCount: number;
  modelR2: number;
  modelMae: number;
  blendWeightChannel: number;
  rankedCandidates: YouTubeTitleScoreResult[];
  bestScheduleSlots: YouTubeScheduleSlot[];
  trainedAtUtc: string;
}

export interface EmotionProbability {
  emotion: string;
  probability: number;
}

export interface EmotionPrediction {
  text: string;
  emotion: string;
  confidence: number;
  energy: number;
  recommendedExpression: string;
  recommendedCameraMotion: string;
  recommendedSfxMood: string;
  recommendedTtsStyle: string;
  distribution: EmotionProbability[];
}

export interface MlEmotionLineResult {
  index: number;
  contextLabel: string | null;
  prediction: EmotionPrediction;
}

export interface MlFeedbackSample {
  id: string;
  userId: string;
  modelKey: string;
  text: string;
  predictedLabel: string | null;
  correctedLabel: string;
  originalConfidence: number | null;
  createdAtUtc: string;
}

export interface SemanticRecommendation {
  itemType: string;
  id: string;
  title: string;
  subtitle: string | null;
  category: string | null;
  route: string | null;
  similarityScore: number;
  matchedTerms: string[];
  sharedConcepts: string[];
}

export interface HighlightCandidate {
  startIndex: number;
  endIndex: number;
  title: string;
  hookLine: string;
  estimatedSeconds: number;
  viralScore: number;
  dominantEmotion: string;
  energy: number;
  reasons: string[];
  tips: string[];
}

export interface AiProviderBanditScore {
  providerId: string;
  capability: string;
  topModel: string | null;
  totalCalls: number;
  decayedSuccessRate: number;
  cacheHitRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  ucbExplorationBonus: number;
  reliabilityScore: number;
  healthGrade: string;
  insight: string;
}

export interface AiCapabilityRoutingAdvice {
  capability: string;
  currentChain: string[];
  recommendedChain: string[];
  differsFromCurrent: boolean;
  providers: AiProviderBanditScore[];
}

export interface AiRoutingBanditReport {
  windowDays: number;
  observedCalls: number;
  capabilities: AiCapabilityRoutingAdvice[];
  computedAtUtc: string;
}
