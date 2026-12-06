import { Component } from '@angular/core';

import { UiHubNavComponent, UiHubNavItem } from './hub-nav.component';

const LIVE_HUB_ITEMS: readonly UiHubNavItem[] = [
  {
    label: 'Playlist Broadcast & Quiz',
    route: '/live',
    exact: true,
    icon: '🔴',
    badge: 'Live',
    badgeTone: 'live',
    title: '24/7 YouTube live stream broadcaster & interactive quiz',
  },
  {
    label: 'Camera Studio',
    route: '/live/camera',
    exact: true,
    icon: '📷',
    badge: 'Live',
    badgeTone: 'live',
    title: 'Local camera capture, face masks and privacy streaming',
  },
  {
    label: 'Duet & Reaction',
    route: '/collab',
    exact: true,
    icon: '🎬',
    badge: 'Studio',
    badgeTone: 'brand',
    title: 'Side-by-side duets, reactions, stitch and commentary',
  },
];

/** Shared navigation strip uniting Playlist Broadcast, Camera Studio & Duet/Reaction recording. */
@Component({
  selector: 'app-live-hub-nav',
  imports: [UiHubNavComponent],
  template: `<app-hub-nav [items]="items" ariaLabel="Live and capture studios" />`,
})
export class LiveHubNavComponent {
  protected readonly items = LIVE_HUB_ITEMS;
}
