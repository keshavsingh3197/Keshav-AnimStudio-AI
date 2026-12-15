import { Component, inject } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const MUSIC_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Compose AI Songs',
    labelKey: 'studio.hub.music.compose-ai-songs',
    route: '/songs',
    exact: true,
    icon: '🎵',
    badge: 'AI',
    badgeTone: 'ai',
    title: 'Compose original AI songs with Google Lyria',
    titleKey: 'studio.hub.music.compose-ai-songs.title',
  },
  {
    label: 'Master & Release Kit',
    labelKey: 'studio.hub.music.master-release-kit',
    route: '/release',
    exact: true,
    icon: '💿',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Prepare mastered music tracks and release kits',
    titleKey: 'studio.hub.music.master-release-kit.title',
  },
];

/** Shared navigation strip uniting AI Song composition and Music Release Kit. */
@Component({
  selector: 'app-music-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" [ariaLabel]="locale.t('studio.hub.music.aria')" />`,
})
export class MusicHubNavComponent {
  protected readonly items = MUSIC_HUB_ITEMS;
  protected readonly locale = inject(LocaleService);
}
