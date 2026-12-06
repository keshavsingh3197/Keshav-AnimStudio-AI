import { Component } from '@angular/core';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const MUSIC_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Compose AI Songs',
    route: '/songs',
    exact: true,
    icon: '🎵',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Compose original AI songs with Google Lyria',
  },
  {
    label: 'Master & Release Kit',
    route: '/release',
    exact: true,
    icon: '💿',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Prepare mastered music tracks and release kits',
  },
];

/** Shared navigation strip uniting AI Song composition and Music Release Kit. */
@Component({
  selector: 'app-music-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" ariaLabel="Music Studio sections" />`,
})
export class MusicHubNavComponent {
  protected readonly items = MUSIC_HUB_ITEMS;
}
