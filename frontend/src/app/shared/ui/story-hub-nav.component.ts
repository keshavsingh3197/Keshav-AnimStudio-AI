import { Component } from '@angular/core';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const STORY_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Stories',
    route: '/story-agent',
    exact: true,
    icon: '📖',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Story Agent workspace & saved stories',
  },
  {
    label: 'Board',
    route: '/story-agent/board',
    exact: true,
    icon: '▦',
    title: 'Story production pipeline board',
  },
  {
    label: 'Series',
    route: '/story-agent/series',
    exact: true,
    icon: '📚',
    title: 'Multi-episode story series',
  },
  {
    label: 'Live Movie',
    route: '/story-agent/demo/movie',
    exact: true,
    icon: '▶',
    badge: 'New',
    badgeTone: 'new',
    title: 'Write a comedy or spoof script and watch it played live by built-in 2D cartoons',
  },
  {
    label: 'Templates',
    route: '/story-template',
    exact: true,
    icon: '🧩',
    title: 'Story templates & batch packs',
  },
  {
    label: 'Animal Studio',
    route: '/animals',
    exact: true,
    icon: '🐾',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Animal Reels AI studio',
  },
  {
    label: 'Comedy Studio',
    route: '/automation/comedy',
    exact: true,
    icon: '🎭',
    badge: 'Studio',
    badgeTone: 'brand',
    title: '3D Comedy Story & Reel studio',
  },
];

/** Shared navigation bar uniting Story Agent, Pipeline Board, Series, Live Movie, Templates, Animal Studio & Comedy Studio. */
@Component({
  selector: 'app-story-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" ariaLabel="Story and creator studios" />`,
})
export class StoryHubNavComponent {
  protected readonly items = STORY_HUB_ITEMS;
}
