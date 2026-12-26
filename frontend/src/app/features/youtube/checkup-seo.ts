import { HASHTAGS, splitTags } from './checkup-draft';
import { liveT } from '../../core/i18n/live.i18n';

export type SeoStatus = 'ok' | 'warn' | 'bad';

export interface SeoCheck {
  id: string;
  label: string;
  status: SeoStatus;
  /** What to do, shown when the check isn't fully passed. */
  tip: string;
  weight: number;
}

export interface SeoInput {
  title: string;
  description: string;
  tagsText: string;
  pinnedComment?: string;
  isShort: boolean;
  durationSeconds: number | null;
}

/** Words of three letters or more, lower-cased - what a title and a tag are compared by. */
function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? []);
}

/**
 * Checks a draft against what is widely published as YouTube search practice: a title that
 * shows in full and leads with the search phrase, a description whose first 125 characters
 * carry the subject, three to five hashtags, a sensible tag list, chapters on longer videos.
 * It is guidance, not a ranking guarantee - nothing here is something YouTube refuses.
 */
export function seoChecks(input: SeoInput): SeoCheck[] {
  const title = input.title.trim();
  const description = input.description.trim();
  const tags = splitTags(input.tagsText);
  const tagChars = tags.join(',').length;
  const hashtags = new Set((description.match(HASHTAGS) ?? []).map((h) => h.toLowerCase()));
  const titleWords = words(title);
  const opening = description.slice(0, 125).toLowerCase();
  const checks: SeoCheck[] = [];

  const full = input.isShort ? 50 : 60;
  checks.push({
    id: 'title-length', label: liveT('studio.live.titleFitsAboutP0Characters', { p0: full }), weight: 15,
    status: title.length === 0 ? 'bad' : title.length <= full ? 'ok' : title.length <= 75 ? 'warn' : 'bad',
    tip: liveT('studio.live.titleP0CharactersLongerTitles', { p0: title.length, p1: input.isShort ? ' on a phone' : ' in search' }),
  });

  const shouting = title.split(/\s+/).filter((w) => w.length > 3 && w === w.toUpperCase() && /\p{Lu}/u.test(w)).length;
  checks.push({
    id: 'title-caps', label: liveT('studio.live.noAllCapsWordsTitle'), weight: 5,
    status: shouting === 0 ? 'ok' : shouting <= 1 ? 'warn' : 'bad',
    tip: liveT('studio.live.allCapsWordsReadShouting'),
  });

  const lead = title.toLowerCase().slice(0, 45);
  const firstTag = tags[0] ? words(tags[0]) : [];
  checks.push({
    id: 'title-keyword', label: liveT('studio.live.titleStartsMainSearchPhrase'), weight: 15,
    status: firstTag.length === 0 ? 'warn' : firstTag.some((w) => lead.includes(w)) ? 'ok' : 'bad',
    tip: firstTag.length === 0
      ? liveT('studio.live.addTagsFirstFirstTag')
      : liveT('studio.live.putP0FirstTagIts', { p0: tags[0] }),
  });

  checks.push({
    id: 'description-opening', label: liveT('studio.live.first125CharactersCarrySubject'), weight: 15,
    status: description.length < 40 ? 'bad' : titleWords.some((w) => w.length >= 4 && opening.includes(w)) ? 'ok' : 'warn',
    tip: liveT('studio.live.searchShowsOnlyFirst125'),
  });

  const wordCount = description.split(/\s+/).filter(Boolean).length;
  const wantWords = input.isShort ? 15 : 80;
  checks.push({
    id: 'description-length', label: input.isShort ? liveT('studio.live.descriptionGivesSomeContext') : liveT('studio.live.descriptionDetailed80Words'), weight: 10,
    status: wordCount >= wantWords ? 'ok' : wordCount >= wantWords / 2 ? 'warn' : 'bad',
    tip: input.isShort
      ? liveT('studio.live.addLineTwoAboutSubject')
      : liveT('studio.live.longerDescriptionsGiveYoutubeMore'),
  });

  const tagNote = hashtags.size > 15 ? liveT('studio.live.moreThan15HashtagsMakes') : liveT('studio.live.useThreeFiveRelevantHashtags');
  checks.push({
    id: 'hashtags', label: liveT('studio.live.threeFiveHashtags'), weight: 10,
    status: hashtags.size > 15 ? 'bad' : hashtags.size >= 3 && hashtags.size <= 5 ? 'ok' : hashtags.size >= 1 ? 'warn' : 'bad',
    tip: tagNote,
  });

  if (input.isShort) {
    const hasShorts = hashtags.has('#shorts') || /#shorts/i.test(title);
    checks.push({
      id: 'shorts-tag', label: '#Shorts is included', weight: 5,
      status: hasShorts ? 'ok' : 'warn',
      tip: liveT('studio.live.addShortsTitleDescriptionSo'),
    });
  }

  checks.push({
    id: 'tags', label: liveT('studio.live.usefulTagList825'), weight: 10,
    status: tags.length === 0 ? 'bad' : tags.length >= 8 && tags.length <= 25 && tagChars <= 450 ? 'ok' : tagChars > 500 ? 'bad' : 'warn',
    tip: liveT('studio.live.youHaveP0TagP1', { p0: tags.length, p1: tags.length === 1 ? '' : 's', p2: tagChars }),
  });

  if (!input.isShort && (input.durationSeconds ?? 0) >= 300) {
    checks.push({
      id: 'chapters', label: liveT('studio.live.chaptersTimestampsLongerVideo'), weight: 10,
      status: /(^|\n)\s*0?0:00\b/.test(description) ? 'ok' : 'warn',
      tip: liveT('studio.live.videosOverFiveMinutesDo'),
    });
  }

  checks.push({
    id: 'pinned', label: liveT('studio.live.pinnedCommentReady'), weight: 5,
    status: (input.pinnedComment ?? '').trim().length > 0 ? 'ok' : 'warn',
    tip: liveT('studio.live.pinnedQuestionInvitationSparksFirst'),
  });

  return checks;
}

/** 0-100, weighting each check and counting a warning as half. */
export function seoScore(checks: readonly SeoCheck[]): number {
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  if (total === 0) return 0;
  const earned = checks.reduce((sum, c) => sum + c.weight * (c.status === 'ok' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  return Math.round((earned / total) * 100);
}
