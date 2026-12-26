import { AdminAuditEntry } from '../../core/models/api.models';
import { parseUtc } from './admin-format';
import { tr } from './admin-i18n';

/**
 * What each audit action code means, as a sentence, a category and how much attention it
 * deserves.
 *
 * The codes are the API and are never renamed; the words here are not, so they can be
 * improved without a migration. A code this file has not heard of still renders - it falls
 * back to a category taken from its prefix and a readable form of the code itself - so a
 * new backend action never shows up as a blank row.
 */
export type AuditCategory =
  | 'members' | 'access' | 'ai' | 'render' | 'branding' | 'youtube' | 'settings' | 'database';

export type AuditTone = 'ok' | 'warn' | 'err' | 'brand' | '';

export interface AuditCategoryInfo {
  id: AuditCategory;
  label: string;
  icon: string;
}

export interface AuditKind {
  label: string;
  category: AuditCategory;
  tone: AuditTone;
  /** Changes who can get in, or what can speak for the studio - the ones worth a second look. */
  sensitive: boolean;
}

export const AUDIT_CATEGORIES: readonly AuditCategoryInfo[] = [
  { id: 'members', get label() { return tr('studio.admin.audit-catalog.sign-ups-members'); }, icon: '🧑‍🤝‍🧑' },
  { id: 'access', get label() { return tr('studio.admin.audit-catalog.access-security'); }, icon: '🔐' },
  { id: 'ai', get label() { return tr('studio.admin.audit-catalog.ai-providers'); }, icon: '🤖' },
  { id: 'render', get label() { return tr('studio.admin.audit-catalog.renders'); }, icon: '🎞️' },
  { id: 'branding', get label() { return tr('studio.admin.audit-catalog.branding'); }, icon: '🛡️' },
  { id: 'youtube', get label() { return tr('studio.admin.audit-catalog.youtube-drive'); }, icon: '▶️' },
  { id: 'settings', get label() { return tr('studio.admin.audit-catalog.settings-storage'); }, icon: '⚙️' },
  { id: 'database', get label() { return tr('studio.admin.audit-catalog.database'); }, icon: '🗄️' },
];

const kind = (
  label: string, category: AuditCategory, tone: AuditTone = '', sensitive = false,
): AuditKind => ({
  // A getter so the label follows the UI language; `label` is a studio.admin.* key (or plain text).
  get label() { return tr(label); },
  category, tone, sensitive,
});

const KINDS: Readonly<Record<string, AuditKind>> = {
  'signup.approved': kind('studio.admin.audit-catalog.approved-an-access-request', 'members', 'ok', true),
  'signup.rejected': kind('studio.admin.audit-catalog.rejected-an-access-request', 'members', 'err', true),
  'signup.settings': kind('studio.admin.audit-catalog.opened-or-closed-access-requests', 'members', 'warn', true),
  'member.deactivated': kind('studio.admin.audit-catalog.switched-a-member-off', 'members', 'warn', true),
  'member.reactivated': kind('studio.admin.audit-catalog.switched-a-member-back-on', 'members', 'ok', true),

  'access-control.updated': kind('studio.admin.audit-catalog.changed-guest-quotas-and-access-rules', 'access', 'brand', true),
  'access-control.ui-navigation': kind('studio.admin.audit-catalog.changed-which-pages-each-audience-sees', 'access', 'brand', true),
  'user-scopes.purge-guests': kind('studio.admin.audit-catalog.purged-inactive-guest-projects', 'access', 'warn', true),

  'ai.provider.update': kind('studio.admin.audit-catalog.changed-provider-settings', 'ai'),
  'ai.provider.reset': kind('studio.admin.audit-catalog.reset-a-provider-to-the-configuration', 'ai'),
  'ai.key.install': kind('studio.admin.audit-catalog.installed-or-rotated-an-api-key', 'ai', 'brand', true),
  'ai.key.remove': kind('studio.admin.audit-catalog.removed-an-api-key', 'ai', 'warn', true),
  'ai.chain.save': kind('studio.admin.audit-catalog.changed-a-fallback-order', 'ai'),
  'ai.provider.test': kind('studio.admin.audit-catalog.tested-a-connection', 'ai'),

  'render.job.cancel': kind('studio.admin.audit-catalog.cancelled-a-render', 'render', 'warn'),
  'render.job.requeue': kind('studio.admin.audit-catalog.queued-a-render-again', 'render'),

  'branding.channel-created': kind('studio.admin.audit-catalog.added-a-brand-channel', 'branding', 'ok'),
  'branding.channel-renamed': kind('studio.admin.audit-catalog.renamed-a-brand-channel', 'branding'),
  'branding.channel-made-default': kind('studio.admin.audit-catalog.made-a-channel-the-default', 'branding'),
  'branding.channel-deleted': kind('studio.admin.audit-catalog.removed-a-brand-channel', 'branding', 'warn', true),
  'branding.updated': kind('studio.admin.audit-catalog.changed-a-watermark', 'branding'),
  'branding.logo-uploaded': kind('studio.admin.audit-catalog.uploaded-a-watermark-logo', 'branding'),
  'branding.outro-updated': kind('studio.admin.audit-catalog.changed-an-end-card', 'branding'),
  'branding.outro-uploaded': kind('studio.admin.audit-catalog.uploaded-end-card-media', 'branding'),
  'branding.outro-qr-uploaded': kind('studio.admin.audit-catalog.uploaded-an-end-card-qr-code', 'branding'),
  'branding.publishing-updated': kind('studio.admin.audit-catalog.changed-youtube-publishing-defaults', 'branding'),

  'youtube.channel.connect': kind('studio.admin.audit-catalog.connected-a-youtube-channel', 'youtube', 'ok', true),
  'youtube.channel.disconnect': kind('studio.admin.audit-catalog.disconnected-a-youtube-channel', 'youtube', 'warn', true),
  'google.drive.connect': kind('studio.admin.audit-catalog.connected-google-drive', 'youtube', 'ok', true),
  'google.drive.disconnect': kind('studio.admin.audit-catalog.disconnected-google-drive', 'youtube', 'warn', true),
  'youtube.video.details': kind('studio.admin.audit-catalog.updated-a-video-s-details', 'youtube'),
  'youtube.video.thumbnail': kind('studio.admin.audit-catalog.changed-a-video-s-thumbnail', 'youtube'),
  'youtube.video.schedule': kind('studio.admin.audit-catalog.scheduled-a-video', 'youtube'),
  'youtube.video.comment': kind('studio.admin.audit-catalog.posted-a-comment', 'youtube'),
  'youtube.video.forget': kind('studio.admin.audit-catalog.unlinked-a-video', 'youtube'),
  'youtube.handoff.apply': kind('studio.admin.audit-catalog.applied-a-phone-handoff', 'youtube'),
  'youtube.live.create': kind('studio.admin.audit-catalog.created-a-live-broadcast', 'youtube'),
  'live.key-saved': kind('studio.admin.audit-catalog.saved-a-stream-key', 'youtube', 'brand', true),
  'live.key-removed': kind('studio.admin.audit-catalog.removed-a-stream-key', 'youtube', 'warn', true),

  'settings.update': kind('studio.admin.audit-catalog.changed-an-application-setting', 'settings'),
  'settings.reset': kind('studio.admin.audit-catalog.reset-an-application-setting', 'settings'),
  'settings.refresh': kind('studio.admin.audit-catalog.reloaded-application-settings', 'settings'),
  'storage.quota.updated': kind('studio.admin.audit-catalog.changed-the-storage-quota', 'settings'),

  'database.migrate_to_sql': kind('studio.admin.audit-catalog.migrated-the-database-to-sql-server', 'database', 'warn', true),
  'database.sync_drive_data': kind('studio.admin.audit-catalog.synced-drive-data-between-databases', 'database'),
};

const PREFIX_CATEGORY: readonly (readonly [string, AuditCategory])[] = [
  ['signup.', 'members'], ['member.', 'members'],
  ['access-control.', 'access'], ['user-scopes.', 'access'],
  ['ai.', 'ai'], ['render.', 'render'], ['branding.', 'branding'],
  ['youtube.', 'youtube'], ['google.', 'youtube'], ['live.', 'youtube'],
  ['settings.', 'settings'], ['storage.', 'settings'], ['database.', 'database'],
];

export function auditKind(action: string): AuditKind {
  const known = KINDS[action];
  if (known) return known;

  const category = PREFIX_CATEGORY.find(([prefix]) => action.startsWith(prefix))?.[1] ?? 'settings';
  const words = action.replace(/[._-]+/g, ' ').trim();
  return kind(words ? words.charAt(0).toUpperCase() + words.slice(1) : tr('studio.admin.audit-catalog.unknown-change'), category);
}

export function auditCategory(id: AuditCategory): AuditCategoryInfo {
  return AUDIT_CATEGORIES.find((c) => c.id === id) ?? AUDIT_CATEGORIES[0];
}

/** "a1b2c3d4…" for an opaque id, the whole thing for an email - ids are noise at a glance. */
export function shortActor(actor: string | null): string {
  if (!actor) return tr('studio.admin.audit-catalog.unknown');
  if (actor.includes('@') || actor.length <= 14) return actor;
  return `${actor.slice(0, 8)}…`;
}

export interface AuditRow {
  /** Position in the loaded list - what the template tracks by. */
  id: number;
  /** Stable across reloads, so a row the admin opened stays open when the list refreshes. */
  key: string;
  entry: AdminAuditEntry;
  kind: AuditKind;
  category: AuditCategoryInfo;
  time: number;
  /** Lower-cased text the search box looks through. */
  haystack: string;
}

export function toAuditRows(entries: readonly AdminAuditEntry[]): AuditRow[] {
  return entries.map((entry, id) => {
    const k = auditKind(entry.action);
    const category = auditCategory(k.category);

    return {
      id,
      key: `${entry.atUtc}|${entry.action}|${entry.target ?? ''}|${entry.actorUserId ?? ''}`,
      entry,
      kind: k,
      category,
      time: parseUtc(entry.atUtc),
      haystack: [
        k.label, category.label, entry.action, entry.target, entry.before, entry.after,
        entry.actorUserId, entry.remoteAddress,
      ].filter(Boolean).join(' ').toLowerCase(),
    };
  });
}
