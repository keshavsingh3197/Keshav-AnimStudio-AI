import { Component, inject } from '@angular/core';

import { LocaleService } from '../../core/services/locale.service';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const LIVE_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Playlist Broadcast & Quiz',
    labelKey: 'studio.hub.live.playlist-broadcast-quiz',
    route: '/live',
    exact: true,
    icon: '🔴',
    badge: 'Live',
    badgeTone: 'live',
    title: '24/7 YouTube live stream broadcaster & interactive quiz',
    titleKey: 'studio.hub.live.playlist-broadcast-quiz.title',
  },
  {
    label: 'Camera Studio',
    labelKey: 'studio.hub.live.camera-studio',
    route: '/live/camera',
    exact: true,
    icon: '📷',
    badge: 'Live',
    badgeTone: 'live',
    title: 'Local camera capture, face masks and privacy streaming',
    titleKey: 'studio.hub.live.camera-studio.title',
  },
  {
    label: 'Duet & Reaction',
    labelKey: 'studio.hub.live.duet-reaction',
    route: '/collab',
    exact: true,
    icon: '🎬',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Side-by-side duets, reactions, stitch and commentary',
    titleKey: 'studio.hub.live.duet-reaction.title',
  },
];

/** Shared navigation strip uniting Playlist Broadcast, Camera Studio & Duet/Reaction recording. */
@Component({
  selector: 'app-live-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" [ariaLabel]="locale.t('studio.hub.live.aria')" />`,
})
export class LiveHubNavComponent {
  protected readonly items = LIVE_HUB_ITEMS;
  protected readonly locale = inject(LocaleService);
}
