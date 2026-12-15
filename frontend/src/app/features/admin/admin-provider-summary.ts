import { AdminProvider, AdminProviders } from '../../core/models/api.models';
import { tr } from './admin-i18n';

export const CAPABILITIES = ['Text', 'Image', 'Speech', 'Transcription'] as const;

export type Tone = 'ok' | 'warn' | 'err' | '';

export interface CapabilitySummary {
  capability: string;
  tone: Tone;
  headline: string;
  detail: string;
}

export function capabilityLabel(capability: string): string {
  switch (capability) {
    case 'Text': return tr('studio.admin.provider-summary.writing');
    case 'Image': return tr('studio.admin.provider-summary.pictures');
    case 'Speech': return tr('studio.admin.provider-summary.voices');
    case 'Transcription': return tr('studio.admin.provider-summary.listening');
    default: return capability;
  }
}

/** Can the studio do this kind of work right now, and through which provider? */
export function summariseCapability(data: AdminProviders, capability: string): CapabilitySummary {
  const chain = data.chains.find((c) => c.capability === capability);
  const label = capabilityLabel(capability).toLowerCase();

  if (!chain || chain.providerIds.length === 0) {
    return { capability, tone: '', get headline() { return tr('studio.admin.provider-summary.off'); }, get detail() { return tr('studio.admin.provider-summary.nothing-is-listed-so-this-is'); } };
  }

  const members = chain.providerIds
    .map((id) => data.providers.find((p) => p.id === id))
    .filter((p): p is AdminProvider => !!p);
  const index = members.findIndex((p) => p.enabled && p.ready);

  if (index < 0) {
    return { capability, tone: 'err', get headline() { return tr('studio.admin.provider-summary.nothing-ready'); }, get detail() { return tr('studio.admin.provider-summary.no-provider-in-the-order-can', [label]); } };
  }
  if (index === 0) {
    return {
      capability, tone: 'ok', headline: members[0].displayName,
      detail: members.length > 1 ? tr('studio.admin.provider-summary.first-of-others-stand-by', [members.length]) : tr('studio.admin.provider-summary.the-only-one-listed'),
    };
  }
  return {
    capability, tone: 'warn', headline: members[index].displayName,
    get detail() { return tr('studio.admin.provider-summary.earlier-being-skipped', [index, index === 1 ? 'one is' : 'ones are']); },
  };
}
