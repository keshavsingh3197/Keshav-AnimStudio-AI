/**
 * Labels, option lists and limits for the automation hub. Kept apart from the component so the
 * component file holds behaviour only; nothing here has state.
 */
import type { AutomationNarrativeMode, AutomationPostMode, AutomationPostStatus, AutomationSourceType, AutomationStageSettings, AutomationVideoFormat, AutomationVideoStrategy, AutomationVisualEngine, SubtitleMotionPreset } from '../../core/services/automation.service';

export type HubTab = 'queue' | 'dailyBatch' | 'rashifal' | 'clipTemplates' | 'rules' | 'settings';
export type QueueStatusFilter = 'all' | 'pending' | 'ready' | 'generating' | 'published' | 'failed';

export const SOURCE_LABELS: Record<AutomationSourceType, { label: string; icon: string; badge: string; color: string; banner: string }> = {
  HinduPanchang: { label: 'Hindu Panchang', icon: 'ॐ', badge: 'Hindu / Spiritual', color: '#F59E0B', banner: "TODAY'S HINDU PANCHANG" },
  DailyRashifal: { label: 'Daily Rashifal (12 Rashis)', icon: '♈', badge: 'Zodiac & Upay', color: '#8B5CF6', banner: 'AAJ KA RASHIFAL • 12 RASHIS' },
  HinduFestival: { label: 'Hindu Festival / Vrat', icon: '🪔', badge: 'Festival Alert', color: '#EC4899', banner: 'FESTIVAL & VRAT SPECIAL' },
  DailyKatha: { label: 'Daily Vedic Katha', icon: '📿', badge: 'Sacred Story', color: '#A855F7', banner: 'PAURANIK KATHA & DIALOGUE' },
  AajKaItihaas: { label: 'Aaj Ka Itihaas', icon: '🌍', badge: 'World / History', color: '#E11D48', banner: 'AAJ KA ITIHAAS • ON THIS DAY' },
  Pratiyogita: { label: 'Pratiyogita Spotlight', icon: '🏆', badge: 'Contests & GK', color: '#06B6D4', banner: 'PRATIYOGITA • EXAM & QUIZ PULSE' },
  EcosystemSpotlight: { label: 'Ecosystem Promo', icon: '🚀', badge: 'Website Traffic', color: '#10B981', banner: 'CONTENT OF THE DAY • SPOTLIGHT' },
  CustomPrompt: { label: 'Custom AI Prompt', icon: '✨', badge: 'Custom Pipeline', color: '#10B981', banner: 'CONTENT OF THE DAY • SPOTLIGHT' },
  FunnyComedy: { label: 'Comedy Shorts', icon: '😂', badge: 'Comedy / Memes', color: '#F97316', banner: 'KESHAV-ANIM-FF • COMEDY SHORT' },
  DevotionalPrarthana: { label: 'Daily Devotional Reels (Shiv/Krishna/Ram)', icon: '🪷', badge: 'Bhakti + Custom Voice', color: '#F59E0B', banner: 'DAILY DEVOTIONAL PRARTHANA' },
  CreatorTips: { label: 'YouTuber & Creator Tips', icon: '🎬', badge: 'Creator Tutorials', color: '#38BDF8', banner: 'YOUTUBE CREATOR WORKFLOW' },
};

export const DEITY_FOCUS_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'auto', label: 'Daily Rotating Deities (Shiv, Krishna, Ram, Hanuman, Devi)' },
  { value: 'shiv', label: '🔱 Lord Shiv / Mahadev Daily Prarthana' },
  { value: 'krishna', label: '🦚 Shri Krishna Daily Bhakti' },
  { value: 'ram', label: '🏹 Prabhu Shri Ram Daily Prarthana' },
  { value: 'ram-krishna', label: '✨ Shri Ram & Shri Krishna Hari-Har' },
  { value: 'hanuman', label: '🔥 Sankat Mochan Hanuman Ji' },
  { value: 'devi', label: '🌺 Maa Durga Shakti Aradhana' },
];

export const FORMAT_OPTIONS: { value: AutomationVideoFormat; label: string; shortLabel: string }[] = [
  { value: 'Vertical', label: '9:16 Vertical (Shorts / Reels)', shortLabel: 'Short 9:16' },
  { value: 'Wide', label: '16:9 Wide (Full Video)', shortLabel: 'Full 16:9' },
  { value: 'CommunityPost', label: 'YouTube Community Post + 1:1 Card', shortLabel: 'Community Post' },
];

export const SUBTITLE_PRESETS: { value: SubtitleMotionPreset; label: string }[] = [
  { value: 'event-glow', label: 'Event Color Glow' },
  { value: 'karaoke-pulse', label: 'Karaoke Word Pulse' },
  { value: 'classic-clean', label: 'Classic Editorial' },
];

export const MODE_LABELS: Record<AutomationPostMode, string> = {
  PreviewOnly: 'Preview List Only (Manual Video/Post)',
  AutoVideoAndPreview: 'Auto-Attach / AI Video -> Wait Approval',
  FullAutopilot: 'Full Autopilot (Prepare -> Video -> YouTube)',
};

export const STRATEGY_LABELS: Record<AutomationVideoStrategy, string> = {
  PreferClipTemplatesWithGeminiVoice: 'Reusable Clip Templates + Gemini Voice + Captions',
  AutoGenerateAnimated3DVideo: 'Built-in 3D Animated Engine (Auto & Free)',
  PreferUnusedDriveClipThenAiRender: 'Unused Drive Clip -> Else Clip Templates / AI Auto',
  PreferUnusedDriveClipOnly: 'Unused Drive Clip Only',
  PreferFinishedRenderJob: 'Finished Studio Render Only',
  AutoGenerateStoryVideo: 'Always Generate AI Story Video',
  ManualAttachOnly: 'Manual Video Attach Only',
};

export const STATUS_BADGE: Record<AutomationPostStatus, { label: string; tone: string }> = {
  PreparedPreview: { label: 'Preview Ready', tone: 'warn' },
  GeneratingVideo: { label: 'Rendering AI Video…', tone: 'info' },
  VideoReadyForReview: { label: 'Video Attached — Ready', tone: 'ok' },
  Approved: { label: 'Scheduled / Approved', tone: 'info' },
  Publishing: { label: 'Uploading to YouTube…', tone: 'info' },
  Published: { label: 'Published Live', tone: 'ok' },
  Failed: { label: 'Needs Attention', tone: 'err' },
  Skipped: { label: 'Skipped', tone: 'muted' },
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type WizardEngine = Exclude<AutomationVisualEngine, 'Auto' | 'ClipTemplateVoiceover' | 'CreatorTutorialStudio'>;
export type WizardStep = 'engine' | 'source' | 'background' | 'audio' | 'template' | 'clips';
export type StageSide = 'left' | 'right';
export interface ScenePicMeta {
  name: string;
  reasonText: string;
}
export interface GenerateWizardState {
  postId: string;
  engine: WizardEngine;
  source: 'ai' | 'template';
  step: WizardStep;
  /** Enhanced 3D stage draft; saved to the post just before the render or template step. */
  stage: AutomationStageSettings;
  /** 'default' keeps the animated 3D stage; 'picture' uses a background template. */
  backdrop: 'default' | 'picture';
}

/**
 * Default spots of the two main characters (mirrors ProceduralCharacterRenderer) and the figure box size per unit of
 * scale, as fractions of the frame, so the placement editor matches the rendered video.
 */
export const STAGE_DEFAULTS = {
  vertical: { left: { x: 0.27, y: 0.555 }, right: { x: 0.73, y: 0.555 }, boxW: 0.143, boxH: 0.127 },
  wide: { left: { x: 0.24, y: 0.77 }, right: { x: 0.76, y: 0.77 }, boxW: 0.086, boxH: 0.242 },
} as const;

export const DEFAULT_STAGE: AutomationStageSettings = {
  backgroundTemplateAssetId: null,
  locationPrompt: null,
  leftCharacter: null,
  rightCharacter: null,
  // Voice only unless chosen: most posts get their own song or score added later in YouTube or an editor.
  includeBackgroundMusic: false,
  followScriptExactly: true,
  reviewSteps: false,
  attachedSongId: null,
  voiceProfileId: null,
  presentationMode: 'Default',
  bgmVolumePercent: null,
};
export const MAX_TEMPLATE_BYTES = 25 * 1024 * 1024;
export const TEMPLATE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Story-engine stage summaries (set by the server's poller) that mean the run is waiting for a pasted script. */
export const AWAITING_SCRIPT_SUMMARIES = new Set(['Waiting for your pasted script', 'Preparing script template']);
/** Start of the stage summary while a story waits for a review (mirrors the server's ReviewSummaryPrefix). */
export const REVIEW_SUMMARY_PREFIX = 'Waiting for your review: ';
export const TEMPLATE_POLL_MS = 3_000;
/** Poll faster than the 5s background poll while an Enhanced 3D render request is in flight. */
export const RENDER_POLL_MS = 2_000;

/** Enhanced 3D render steps, keyed by the percent each starts at (mirrors backend ProceduralRenderStages). */
export const RENDER_STEPS: ReadonlyArray<{ label: string; from: number }> = [
  { label: 'Dialogue', from: 0 },
  { label: 'Voices', from: 12 },
  { label: 'Music & subtitles', from: 42 },
  { label: 'Animating frames', from: 50 },
  { label: 'Encode & save', from: 92 },
];

export const WIZARD_ENGINE_OPTIONS: { value: WizardEngine; icon: string; label: string; hint: string; quality: string }[] = [
  {
    value: 'AiRealisticStory', icon: '🎬', label: 'AI Realistic Story',
    hint: 'Film-like AI pictures per scene, a consistent cast, one voice per character, talking faces, cinematic moves and music.',
    quality: 'Best quality',
  },
  {
    value: 'StorageImagesStory', icon: '🖼', label: 'Storage Images Story',
    hint: 'Your own Studio Storage pictures, animated scene by scene with the cast voices and music.',
    quality: 'Your pictures',
  },
  {
    value: 'Procedural3D', icon: '⚡', label: 'Enhanced 3D (fast)',
    hint: 'A stylised multi-act stage rendered locally with FFmpeg. No AI image credits needed.',
    quality: 'Fast & free',
  },
  {
    value: 'DevotionalImageReel', icon: '🪷', label: 'Devotional Image Reel (Custom Voice)',
    hint: 'Rounded-vignette deity images on dark stage with smooth non-shaking zoom/orbit/rotate motion, top synced captions, Google custom voice & quiet BGM.',
    quality: 'Custom Voice · Top Captions',
  },
];

export const VISUAL_ENGINE_OPTIONS: { value: AutomationVisualEngine; label: string; hint: string }[] = [
  { value: 'Auto', label: 'Auto Engine', hint: 'Follow rule strategy' },
  { value: 'ClipTemplateVoiceover', label: 'Clip Templates + Gemini Voice', hint: 'Reusable Flow/Studio video clips stitched with Gemini voiceover, BGM & synced captions' },
  { value: 'AiRealisticStory', label: 'AI Realistic Story', hint: 'Multi-scene AI visuals + characters + TTS + BGM' },
  { value: 'StorageImagesStory', label: 'Storage Images + Story', hint: 'Animate your Studio Storage pictures with AI voice & cast' },
  { value: 'Procedural3D', label: 'Enhanced 3D Animated', hint: 'Fast local multi-act 3D stage + optional storage backdrops' },
  { value: 'DevotionalImageReel', label: 'Devotional Image Reel', hint: 'Dark rounded-vignette photo motion + top captions + custom voice' },
  { value: 'CreatorTutorialStudio', label: 'Creator Tutorial Studio', hint: 'Animated metrics, privacy-masked Studio walkthrough & talking-head presenter PIP' },
];

export const NARRATIVE_MODE_OPTIONS: { value: AutomationNarrativeMode; label: string; shortLabel: string }[] = [
  { value: 'Auto', label: 'Auto (Short 9:16 / Full Story 16:9)', shortLabel: 'Auto Length' },
  { value: 'ShortReel', label: 'Short Reel (<= 60s)', shortLabel: 'Short <= 60s' },
  { value: 'FullStory', label: 'Full Complete Story (Short < 3 min · 16:9 video up to 60 min)', shortLabel: 'Full Story' },
];

/** YouTube's limit for a Short; vertical and community videos stay within it. */
export const SHORT_MAX_SECONDS = 180;
/** A full 16:9 video may run the whole story up to 1 hour (matches the server's limit). */
export const FULL_VIDEO_MAX_SECONDS = 3600;
