import { Component, inject } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const STORY_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Stories',
    labelKey: 'studio.hub.story.stories',
    route: '/story-agent',
    exact: true,
    icon: '📖',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Story Agent workspace & saved stories',
    titleKey: 'studio.hub.story.stories.title',
  },
  {
    label: 'Board',
    labelKey: 'studio.hub.story.board',
    route: '/story-agent/board',
    exact: true,
    icon: '▦',
    title: 'Story production pipeline board',
    titleKey: 'studio.hub.story.board.title',
  },
  {
    label: 'Series',
    labelKey: 'studio.hub.story.series',
    route: '/story-agent/series',
    exact: true,
    icon: '📚',
    title: 'Multi-episode story series',
    titleKey: 'studio.hub.story.series.title',
  },
  {
    label: 'Live Movie',
    labelKey: 'studio.hub.story.live-movie',
    route: '/story-agent/demo/movie',
    exact: true,
    icon: '▶',
    badge: 'New',
    badgeTone: 'new',
    title: 'Write a comedy or spoof script and watch it played live by built-in 2D cartoons',
    titleKey: 'studio.hub.story.live-movie.title',
  },
  {
    label: 'Templates',
    labelKey: 'studio.hub.story.templates',
    route: '/story-template',
    exact: true,
    icon: '🧩',
    title: 'Story templates & batch packs',
    titleKey: 'studio.hub.story.templates.title',
  },
  {
    label: 'Animal Studio',
    labelKey: 'studio.hub.story.animal-studio',
    route: '/animals',
    exact: true,
    icon: '🐾',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Animal Reels AI studio',
    titleKey: 'studio.hub.story.animal-studio.title',
  },
  {
    label: 'Comedy Studio',
    labelKey: 'studio.hub.story.comedy-studio',
    route: '/automation/comedy',
    exact: true,
    icon: '🎭',
    badge: 'Studio',
    badgeTone: 'brand',
    title: '3D Comedy Story & Reel studio',
    titleKey: 'studio.hub.story.comedy-studio.title',
  },
];

/** Shared navigation bar uniting Story Agent, Pipeline Board, Series, Live Movie, Templates, Animal Studio & Comedy Studio. */
@Component({
  selector: 'app-story-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" [ariaLabel]="locale.t('studio.hub.story.aria')" />`,
})
export class StoryHubNavComponent {
  protected readonly items = STORY_HUB_ITEMS;
  protected readonly locale = inject(LocaleService);
}
