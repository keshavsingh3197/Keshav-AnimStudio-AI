import { Component } from '@angular/core';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const AI_LAB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Animate Lab',
    route: '/animate',
    icon: '✨',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Turn images or videos into animated MP4s',
  },
  {
    label: 'Omni Video Swap',
    route: '/omni-swap',
    icon: '🪄',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Swap characters & backgrounds across any video with Gemini Omni 1.2 Flash',
  },
  {
    label: 'Video → Cartoon',
    route: '/video-cartoon',
    icon: '🎭',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Turn uploaded videos into your channel cartoon cast',
  },
  {
    label: 'Motion Copy & 3D',
    route: '/motion-copy',
    icon: '🕺',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Pose estimation and 3D motion transfer',
  },
  {
    label: 'Media Studio',
    route: '/tools',
    icon: '✂️',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Media downloading, chunking, extraction and conversion',
  },
  {
    label: 'ML Studio',
    route: '/ml-studio',
    icon: '🧠',
    badge: 'ML',
    badgeTone: 'ok',
    title: 'Local Machine Learning: YouTube A/B predictor, semantic recommender, emotion active learning & AI bandit',
  },
];

/** Unified top mode bar shared by Animate Lab, Video → Cartoon, Motion Copy & Media Studio. */
@Component({
  selector: 'app-ai-lab-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" ariaLabel="AI Lab tools" />`,
})
export class AiLabNavComponent {
  protected readonly items = AI_LAB_ITEMS;
}
