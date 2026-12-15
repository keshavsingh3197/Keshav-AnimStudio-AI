import type { AreaDictionary } from '../services/locale.service';
import { I18N_ADMIN } from './admin.i18n';
import { I18N_CLIPS } from './clips.i18n';
import { I18N_LIVE } from './live.i18n';
import { I18N_STORY } from './story.i18n';
import { I18N_VIDEO } from './video.i18n';

/**
 * Feature-area translation dictionaries loaded as a dedicated lazy chunk during
 * app initialization so the initial bootstrap bundle stays within budget while
 * every key is available before the first route renders.
 */
export const EXTRA_AREA_DICTIONARIES: readonly AreaDictionary[] = [
  I18N_ADMIN,
  I18N_CLIPS,
  I18N_LIVE,
  I18N_STORY,
  I18N_VIDEO,
];
