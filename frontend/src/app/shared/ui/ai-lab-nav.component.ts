import { Component, inject } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const AI_LAB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Animate Lab',
    labelKey: 'studio.hub.lab.animate-lab',
    route: '/animate',
    icon: '✨',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Turn images or videos into animated MP4s',
    titleKey: 'studio.hub.lab.animate-lab.title',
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
    labelKey: 'studio.hub.lab.video-cartoon',
    route: '/video-cartoon',
    icon: '🎭',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Turn uploaded videos into your channel cartoon cast',
    titleKey: 'studio.hub.lab.video-cartoon.title',
  },
  {
    label: 'Motion Copy & 3D',
    labelKey: 'studio.hub.lab.motion-copy-3d',
    route: '/motion-copy',
    icon: '🕺',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Pose estimation and 3D motion transfer',
    titleKey: 'studio.hub.lab.motion-copy-3d.title',
  },
  {
    label: 'Media Studio',
    labelKey: 'studio.hub.lab.media-studio',
    route: '/tools',
    icon: '✂️',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Media downloading, chunking, extraction and conversion',
    titleKey: 'studio.hub.lab.media-studio.title',
  },
  {
    label: 'ML Studio',
    labelKey: 'studio.hub.lab.ml-studio',
    route: '/ml-studio',
    icon: '🧠',
    badge: 'ML',
    badgeTone: 'ok',
    title: 'Local Machine Learning: YouTube A/B predictor, semantic recommender, emotion active learning & AI bandit',
    titleKey: 'studio.hub.lab.ml-studio.title',
  },
];

/** Unified top mode bar shared by Animate Lab, Video → Cartoon, Motion Copy & Media Studio. */
@Component({
  selector: 'app-ai-lab-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" [ariaLabel]="locale.t('studio.hub.lab.aria')" />`,
})
export class AiLabNavComponent {
  protected readonly items = AI_LAB_ITEMS;
  protected readonly locale = inject(LocaleService);
}
