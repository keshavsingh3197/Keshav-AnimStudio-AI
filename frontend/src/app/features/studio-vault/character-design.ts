import { CanonFact, DeityEntry, SpeechVoiceOption, VaultCharacterDesignDto } from '../../core/services/studio-vault.service';
import { liveT } from '../../core/i18n/live.i18n';

/** Limits the server enforces (CharacterDesignRules.cs); kept here so the form stops a sheet before it is refused. */
export const DESIGN_LIMITS = {
  personality: 400,
  speakingStyle: 200,
  colours: 6,
  props: 8,
  prop: 40,
  catchphrases: 5,
  catchphrase: 80,
} as const;

/** The form's view of a sheet: lists as one item per line, so they are easy to type. */
export interface DesignDraft {
  personality: string;
  movementStyle: string;
  speakingStyle: string;
  palette: string[];
  props: string;
  catchphrases: string;
  /** `family:voiceId`, or '' for the story's own casting. */
  voice: string;
  canonId: string;
  /** Mood and personality dials, 0-100; a missing one is the middle (50). */
  traits: Record<string, number>;
}

export const TRAIT_MIDDLE = 50;
export const TRAIT_STEP = 10;

/** The dial nudged by `by` (a click on − or +), kept within 0-100; the middle drops out of the sheet. */
export function nudgeTrait(traits: Readonly<Record<string, number>>, id: string, by: number): Record<string, number> {
  return setTrait(traits, id, (traits[id] ?? TRAIT_MIDDLE) + by);
}

export function setTrait(traits: Readonly<Record<string, number>>, id: string, value: number): Record<string, number> {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const out = { ...traits };
  if (v === TRAIT_MIDDLE) delete out[id];
  else out[id] = v;
  return out;
}

/** How the dials make them sound, as the speech engine is told (CharacterTraits.Manner on the server). */
export function mannerOf(traits: Readonly<Record<string, number>>, list: readonly { id: string; lowManner: string; highManner: string }[], speakingStyle: string): string | null {
  const parts: string[] = [];
  for (const t of list) {
    const v = traits[t.id];
    if (v === undefined) continue;
    if (v >= 70) parts.push(t.highManner);
    else if (v <= 30) parts.push(t.lowManner);
  }
  if (speakingStyle.trim()) parts.push(speakingStyle.trim());
  return parts.length ? `speaks ${parts.join('; ')}` : null;
}

export const EMPTY_DRAFT: DesignDraft = {
  personality: '', movementStyle: '', speakingStyle: '', palette: [], props: '', catchphrases: '', voice: '', canonId: '', traits: {},
};

export function voiceKey(v: Pick<SpeechVoiceOption, 'family' | 'voiceId'>): string {
  return `${v.family}:${v.voiceId}`;
}

export function toDraft(d: VaultCharacterDesignDto | null | undefined): DesignDraft {
  if (!d) return { ...EMPTY_DRAFT, palette: [], traits: {} };
  return {
    personality: d.personality ?? '',
    movementStyle: d.movementStyle ?? '',
    speakingStyle: d.speakingStyle ?? '',
    palette: [...(d.palette ?? [])],
    props: (d.props ?? []).join('\n'),
    catchphrases: (d.catchphrases ?? []).join('\n'),
    voice: d.speechVoiceFamily && d.speechVoiceId ? `${d.speechVoiceFamily}:${d.speechVoiceId}` : '',
    canonId: d.canonId ?? '',
    traits: { ...(d.traits ?? {}) },
  };
}

function lines(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n|,/)) {
    const item = raw.trim();
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
  }
  return out;
}

function orNull(s: string): string | null {
  const t = s.trim();
  return t ? t : null;
}

/** The sheet to send, or null when nothing is filled in (which clears it). */
export function fromDraft(d: DesignDraft): VaultCharacterDesignDto | null {
  const [family, ...rest] = d.voice ? d.voice.split(':') : [];
  const dto: VaultCharacterDesignDto = {
    personality: orNull(d.personality),
    movementStyle: orNull(d.movementStyle),
    speakingStyle: orNull(d.speakingStyle),
    palette: [...new Set(d.palette.map((c) => c.trim().toLowerCase()).filter(Boolean))],
    // Catchphrases are lines of speech and may hold commas, so only new lines split them.
    props: lines(d.props),
    catchphrases: d.catchphrases.split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
    speechVoiceFamily: family ? family : null,
    speechVoiceId: rest.length ? rest.join(':') : null,
    canonId: orNull(d.canonId),
    traits: Object.keys(d.traits).length ? { ...d.traits } : null,
  };
  const empty = !dto.personality && !dto.movementStyle && !dto.speakingStyle && !dto.palette.length && !dto.props.length
    && !dto.catchphrases.length && !dto.speechVoiceId && !dto.canonId && !dto.traits;
  return empty ? null : dto;
}

/** What is wrong with the sheet, in the person's words, or null when the server will take it. */
export function draftProblem(d: DesignDraft): string | null {
  const dto = fromDraft(d);
  if (!dto) return null;
  if ((dto.personality?.length ?? 0) > DESIGN_LIMITS.personality) return liveT('studio.live.keepPersonalityUnderP0Characters', { p0: DESIGN_LIMITS.personality });
  if ((dto.speakingStyle?.length ?? 0) > DESIGN_LIMITS.speakingStyle) return liveT('studio.live.keepHowTheySpeakUnder', { p0: DESIGN_LIMITS.speakingStyle });
  if (dto.palette.length > DESIGN_LIMITS.colours) return liveT('studio.live.mostP0Colours', { p0: DESIGN_LIMITS.colours });
  if (dto.palette.some((c) => !/^#[0-9a-f]{6}$/.test(c))) return liveT('studio.live.coloursRrggbb');
  if (dto.props.length > DESIGN_LIMITS.props) return liveT('studio.live.mostP0ThingsTheyCarry', { p0: DESIGN_LIMITS.props });
  if (dto.props.some((p) => p.length > DESIGN_LIMITS.prop)) return liveT('studio.live.keepEachThingTheyCarry', { p0: DESIGN_LIMITS.prop });
  if (dto.catchphrases.length > DESIGN_LIMITS.catchphrases) return liveT('studio.live.mostP0LinesTheyKnown', { p0: DESIGN_LIMITS.catchphrases });
  if (dto.catchphrases.some((p) => p.length > DESIGN_LIMITS.catchphrase)) return liveT('studio.live.keepEachLineUnderP0', { p0: DESIGN_LIMITS.catchphrase });
  return null;
}

/** A deity's facts split by where they come from, so the scriptures are never confused with later iconography. */
export function factsByBasis(entry: DeityEntry | null | undefined): { text: CanonFact[]; tradition: CanonFact[] } {
  const facts = entry?.facts ?? [];
  return { text: facts.filter((f) => f.basis === 'Text'), tradition: facts.filter((f) => f.basis !== 'Text') };
}

/** "Valmiki Ramayana, Sundara Kanda" (or ", throughout" for the whole text) from a fact's source, with the scripture's title when the catalogue has it. */
export function sourceOf(f: CanonFact, titles: Record<string, string> | null | undefined): string {
  const title = f.textId ? titles?.[f.textId] ?? f.textId : '';
  if (!title) return f.where ?? '';
  return f.where ? `${title}, ${f.where}` : `${title}, throughout`;
}

const FAMILY_NAMES: Record<string, string> = { gemini: 'Gemini', openai: 'OpenAI', kokoro: 'Kokoro (on this machine)' };

/** Voices grouped for the picker, in the catalogue's order. */
export function voiceGroups(voices: readonly SpeechVoiceOption[]): { label: string; voices: SpeechVoiceOption[] }[] {
  const groups = new Map<string, SpeechVoiceOption[]>();
  for (const v of voices) {
    const list = groups.get(v.family) ?? [];
    list.push(v);
    groups.set(v.family, list);
  }
  return [...groups].map(([family, list]) => ({ label: FAMILY_NAMES[family] ?? family, voices: list }));
}

export function voiceLabel(v: SpeechVoiceOption): string {
  const lang = v.language ? `, ${v.language}` : '';
  return `${v.voiceId} (${v.gender}, ${v.age}${lang})`;
}
