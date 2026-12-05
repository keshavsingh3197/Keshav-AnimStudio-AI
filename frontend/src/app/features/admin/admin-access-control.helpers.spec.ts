import { UiNavigationItemConfig, UserScopeItem } from '../../core/models/auth.models';
import {
  DAY_MS,
  DEFAULT_POLICY_FORM,
  DEFAULT_PREFS,
  PolicyForm,
  ScopeRow,
  ago,
  buildPersonaViews,
  diffPolicy,
  diffSession,
  diffTabs,
  formatPolicyValue,
  guestCapabilities,
  loadPrefs,
  matchesActivity,
  matchesNavFilter,
  matchesNavQuery,
  matchesScopeFilter,
  mergePolicy,
  parseNumberInput,
  parseStorageMb,
  parseUtc,
  policyErrors,
  purgePreview,
  savePrefs,
  sortChannels,
  sortScopes,
  tabIcon,
  toChannelRows,
  toPolicyForm,
  toScopeRows,
  verdict,
  withCurrent,
} from './admin-access-control.helpers';

const PREFS_KEY = 'animstudio.admin.access.prefs.v1';

const tab = (over: Partial<UiNavigationItemConfig> = {}): UiNavigationItemConfig => ({
  id: 'projects',
  label: 'Projects',
  path: '/projects',
  icon: 'x',
  visibleToAnonymous: true,
  visibleToMembers: true,
  requiresAuth: false,
  isSensitive: false,
  enabled: true,
  ...over,
});

const form = (over: Partial<PolicyForm> = {}): PolicyForm => ({ ...DEFAULT_POLICY_FORM, ...over });

describe('loadPrefs', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('returns the defaults when nothing is stored', () => {
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('falls back to the defaults for unparseable or non-object JSON', () => {
    localStorage.setItem(PREFS_KEY, '{not json');
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
    localStorage.setItem(PREFS_KEY, '42');
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
    localStorage.setItem(PREFS_KEY, 'null');
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('keeps valid fields and replaces invalid ones individually', () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      persona: 'admin',
      navFilter: 'bogus',
      scopeFilter: 'stale',
      scopeActivity: 7,
      scopeSort: { key: 'name', dir: 'sideways' },
      channelSort: { key: 'nope', dir: 'asc' },
    }));
    const prefs = loadPrefs();
    expect(prefs.persona).toBe('admin');
    expect(prefs.navFilter).toBe('all');
    expect(prefs.scopeFilter).toBe('stale');
    expect(prefs.scopeActivity).toBe('any');
    expect(prefs.scopeSort).toEqual({ key: 'name', dir: 'desc' });
    expect(prefs.channelSort).toEqual({ key: 'connected', dir: 'asc' });
  });

  it('only accepts a page size from the allowed list', () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ scopePageSize: 50 }));
    expect(loadPrefs().scopePageSize).toBe(50);
    localStorage.setItem(PREFS_KEY, JSON.stringify({ scopePageSize: 33 }));
    expect(loadPrefs().scopePageSize).toBe(25);
    localStorage.setItem(PREFS_KEY, JSON.stringify({ scopePageSize: '50' }));
    expect(loadPrefs().scopePageSize).toBe(25);
  });

  it('keeps only boolean collapsed flags for known sections', () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      collapsed: { nav: true, policy: false, scopes: 'yes', unknown: true },
    }));
    expect(loadPrefs().collapsed).toEqual({ nav: true, policy: false });
  });

  it('round-trips through savePrefs', () => {
    const prefs = { ...DEFAULT_PREFS, persona: 'member' as const, scopePageSize: 100, collapsed: { session: false } };
    savePrefs(prefs);
    expect(loadPrefs()).toEqual(prefs);
  });

  it('does not throw when storage refuses the write', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    try {
      expect(() => savePrefs(DEFAULT_PREFS)).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});

describe('guest policy form', () => {
  it('fills missing and non-finite server values from the defaults', () => {
    const f = toPolicyForm({
      enabled: false,
      allowRender: false,
      maxRenderDurationSeconds: Number.NaN,
      maxAiCallsPerDay: 7,
      allowYouTubePublish: true,
      allowCloudSave: true,
    });
    expect(f.enabled).toBe(false);
    expect(f.maxGuestProjects).toBe(5);
    expect(f.maxRenderDurationSeconds).toBe(30);
    expect(f.maxAiCallsPerDay).toBe(7);
    expect(f.allowGuestProjectCreation).toBe(true);
    expect(f.allowGoogleDrivePublish).toBe(false);
  });

  it('mergePolicy keeps fields the page does not know about', () => {
    const base = { ...toPolicyForm({} as never), allowedFeatures: ['a', 'b'] } as never;
    const merged = mergePolicy(base, form({ allowRender: false })) as unknown as Record<string, unknown>;
    expect(merged['allowedFeatures']).toEqual(['a', 'b']);
    expect(merged['allowRender']).toBe(false);
  });

  it('mergePolicy substitutes defaults for empty number boxes and tolerates no base', () => {
    const merged = mergePolicy(null, form({ maxGuestProjects: null, maxRenderDurationSeconds: null, maxAiCallsPerDay: null }));
    expect(merged.maxGuestProjects).toBe(5);
    expect(merged.maxRenderDurationSeconds).toBe(30);
    expect(merged.maxAiCallsPerDay).toBe(3);
  });

  it('policyErrors accepts the defaults and the limits themselves', () => {
    expect(policyErrors(DEFAULT_POLICY_FORM)).toEqual({});
    expect(policyErrors(form({ maxGuestProjects: 1, maxRenderDurationSeconds: 120, maxAiCallsPerDay: 0 }))).toEqual({});
    expect(policyErrors(form({ maxGuestProjects: 50, maxRenderDurationSeconds: 5, maxAiCallsPerDay: 50 }))).toEqual({});
  });

  it('policyErrors flags out-of-range, fractional, empty and non-finite numbers', () => {
    const errors = policyErrors(form({ maxGuestProjects: 0, maxRenderDurationSeconds: 121, maxAiCallsPerDay: null }));
    expect(errors.maxGuestProjects).toBe('Use a value from 1 to 50.');
    expect(errors.maxRenderDurationSeconds).toBe('Use a value from 5 to 120.');
    expect(errors.maxAiCallsPerDay).toBe('Enter a whole number.');
    expect(policyErrors(form({ maxGuestProjects: 2.5 })).maxGuestProjects).toBe('Whole numbers only.');
    expect(policyErrors(form({ maxAiCallsPerDay: Infinity })).maxAiCallsPerDay).toBe('Enter a whole number.');
    expect(policyErrors(form({ maxAiCallsPerDay: -1 })).maxAiCallsPerDay).toBe('Use a value from 0 to 50.');
  });

  it('parseNumberInput reads numbers and returns null for empty or unreadable text', () => {
    expect(parseNumberInput(' 12 ')).toBe(12);
    expect(parseNumberInput('2.5')).toBe(2.5);
    expect(parseNumberInput('')).toBeNull();
    expect(parseNumberInput('   ')).toBeNull();
    expect(parseNumberInput('abc')).toBeNull();
    expect(parseNumberInput('Infinity')).toBeNull();
  });

  it('formatPolicyValue formats booleans, seconds and empty numbers', () => {
    expect(formatPolicyValue('enabled', true)).toBe('On');
    expect(formatPolicyValue('allowRender', false)).toBe('Off');
    expect(formatPolicyValue('maxRenderDurationSeconds', 30)).toBe('30 s');
    expect(formatPolicyValue('maxGuestProjects', 5)).toBe('5');
    expect(formatPolicyValue('maxAiCallsPerDay', null)).toBe('empty');
  });

  it('withCurrent adds a non-preset value in order and leaves presets alone', () => {
    expect(withCurrent([15, 30, 60], 45)).toEqual([15, 30, 45, 60]);
    expect(withCurrent([15, 30, 60], 5)).toEqual([5, 15, 30, 60]);
    const presets = [15, 30, 60];
    expect(withCurrent(presets, 30)).toEqual([15, 30, 60]);
    expect(withCurrent(presets, 30)).not.toBe(presets);
  });
});

describe('diffPolicy', () => {
  it('reports nothing when nothing changed', () => {
    expect(diffPolicy(DEFAULT_POLICY_FORM, form())).toEqual([]);
  });

  it('describes a numeric change without a caution', () => {
    const [change] = diffPolicy(form(), form({ maxRenderDurationSeconds: 60 }));
    expect(change).toMatchObject({
      id: 'policy:maxRenderDurationSeconds', section: 'policy', from: '30 s', to: '60 s', caution: null,
    });
  });

  it('cautions only in the risky direction', () => {
    const enable = diffPolicy(form(), form({ allowCloudSave: true }))[0];
    expect(enable.caution).toContain('central database');
    const disable = diffPolicy(form({ allowCloudSave: true }), form({ allowCloudSave: false }))[0];
    expect(disable.caution).toBeNull();

    const turnOff = diffPolicy(form(), form({ enabled: false }))[0];
    expect(turnOff.caution).toContain('no longer be able');
    const turnOn = diffPolicy(form({ enabled: false }), form({ enabled: true }))[0];
    expect(turnOn.caution).toBeNull();
  });

  it('reports each changed field as its own item', () => {
    const changes = diffPolicy(form(), form({ allowYouTubePublish: true, allowGoogleDrivePublish: true, maxAiCallsPerDay: null }));
    expect(changes.map((c) => c.target).sort()).toEqual(['allowGoogleDrivePublish', 'allowYouTubePublish', 'maxAiCallsPerDay']);
    expect(changes.find((c) => c.target === 'maxAiCallsPerDay')?.to).toBe('empty');
  });
});

describe('diffSession', () => {
  it('lists only the changed session fields', () => {
    expect(diffSession({ timeoutMinutes: 30, warningMinutes: 2 }, { timeoutMinutes: 30, warningMinutes: 2 })).toEqual([]);
    const changes = diffSession({ timeoutMinutes: 30, warningMinutes: 2 }, { timeoutMinutes: 60, warningMinutes: 2 });
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ id: 'session:timeoutMinutes', from: '30 min', to: '60 min' });
  });
});

describe('verdict', () => {
  it('hides a disabled tab from every persona, even admins', () => {
    for (const p of ['guest', 'member', 'admin'] as const) {
      expect(verdict(p, tab({ enabled: false }), true)).toEqual({ visible: false, reason: 'Switched off for everyone' });
    }
  });

  it('shows admin-only tabs to administrators alone, regardless of switches', () => {
    const admin = tab({ id: 'admin', visibleToAnonymous: true, visibleToMembers: false });
    expect(verdict('admin', admin, false).visible).toBe(true);
    expect(verdict('member', admin, false).reason).toBe('Administrators only');
    expect(verdict('guest', admin, true).reason).toBe('Administrators only');
  });

  it('follows the member switch for ordinary tabs, including for administrators', () => {
    const t = tab({ visibleToMembers: false });
    expect(verdict('member', t, false).visible).toBe(false);
    expect(verdict('admin', t, false).visible).toBe(false);
    expect(verdict('guest', t, false).visible).toBe(true);
  });

  it('withholds a sensitive tab from guests unless guest YouTube publishing is on', () => {
    const t = tab({ isSensitive: true });
    expect(verdict('guest', t, false).visible).toBe(false);
    expect(verdict('guest', t, true).visible).toBe(true);
    expect(verdict('member', t, false).visible).toBe(true);
  });

  it('hides a tab from guests when its guest switch is off', () => {
    expect(verdict('guest', tab({ visibleToAnonymous: false }), true).reason).toBe('Hidden from guests');
  });
});

describe('buildPersonaViews', () => {
  it('counts visible, added and removed tabs per persona, keeping removed ones in view', () => {
    const saved = [tab({ id: 'a' }), tab({ id: 'b' }), tab({ id: 'c', visibleToAnonymous: false })];
    const draft = [tab({ id: 'a', visibleToAnonymous: false }), tab({ id: 'b' }), tab({ id: 'c', visibleToAnonymous: true })];
    const guest = buildPersonaViews(saved, draft, false, false).find((v) => v.persona === 'guest')!;
    expect(guest.total).toBe(3);
    expect(guest.visible).toBe(2);
    expect(guest.removed).toBe(1);
    expect(guest.added).toBe(1);
    expect(guest.shown.map((i) => i.tab.id)).toEqual(['a', 'b', 'c']);
    expect(guest.hidden).toEqual([]);
  });

  it('treats a tab absent from the saved list as newly added when visible', () => {
    const member = buildPersonaViews([], [tab({ id: 'new' })], false, false).find((v) => v.persona === 'member')!;
    expect(member.added).toBe(1);
    expect(member.removed).toBe(0);
  });

  it('reflects a change to the sensitive-tab rule for guests', () => {
    const t = [tab({ id: 's', isSensitive: true })];
    const guest = buildPersonaViews(t, t, false, true).find((v) => v.persona === 'guest')!;
    expect(guest.added).toBe(1);
  });

  it('returns one view per persona in order', () => {
    expect(buildPersonaViews([], [], false, false).map((v) => v.persona)).toEqual(['guest', 'member', 'admin']);
  });
});

describe('guestCapabilities', () => {
  const byKey = (caps: ReturnType<typeof guestCapabilities>, key: string) => caps.find((c) => c.key === key)!;

  it('says "Not applicable" for limits while anonymous browsing is off', () => {
    const caps = guestCapabilities(form(), form({ enabled: false }));
    expect(byKey(caps, 'browse').value).toBe('Blocked: sign-in required');
    expect(byKey(caps, 'create').value).toBe('Not applicable');
    expect(byKey(caps, 'render').value).toBe('Not applicable');
    expect(byKey(caps, 'ai').value).toBe('Not applicable');
    expect(byKey(caps, 'browse').changed).toBe(true);
    expect(byKey(caps, 'create').changed).toBe(true);
  });

  it('shows "None" for zero AI calls and marks risky publishing options', () => {
    const caps = guestCapabilities(form(), form({ maxAiCallsPerDay: 0, allowYouTubePublish: true }));
    expect(byKey(caps, 'ai')).toMatchObject({ value: 'None', tone: 'off', changed: true });
    expect(byKey(caps, 'youtube')).toMatchObject({ value: 'Allowed', tone: 'risk', changed: true });
    expect(byKey(caps, 'drive')).toMatchObject({ value: 'Blocked', tone: 'safe', changed: false });
  });

  it('uses a placeholder for an empty limit and flags no changes when saved equals draft', () => {
    const caps = guestCapabilities(form(), form());
    expect(caps.every((c) => !c.changed)).toBe(true);
    const empty = guestCapabilities(form({ maxGuestProjects: null }), form({ maxGuestProjects: null }));
    expect(byKey(empty, 'create').value).toBe('Up to ? projects');
  });
});

describe('diffTabs', () => {
  it('reports changed flags with readable words', () => {
    const changes = diffTabs([tab()], [tab({ enabled: false, visibleToMembers: false })]);
    expect(changes.map((c) => c.id).sort()).toEqual(['nav:projects:enabled', 'nav:projects:visibleToMembers']);
    const enabled = changes.find((c) => c.field === 'enabled')!;
    expect([enabled.from, enabled.to]).toEqual(['Enabled', 'Disabled']);
    expect(enabled.title).toBe('Projects · Enabled');
  });

  it('ignores tabs that are new in the draft', () => {
    expect(diffTabs([], [tab()])).toEqual([]);
  });

  it('cautions when a sensitive or sign-in-only tab is opened to guests', () => {
    const saved = tab({ id: 'youtube', label: 'YouTube', isSensitive: true, visibleToAnonymous: false });
    const change = diffTabs([saved], [{ ...saved, visibleToAnonymous: true }])[0];
    expect(change.caution).toContain('sensitive tab');
    const auth = tab({ requiresAuth: true, visibleToAnonymous: false });
    expect(diffTabs([auth], [{ ...auth, visibleToAnonymous: true }])[0].caution).toContain('signed-in');
  });

  it('does not caution for hiding a tab from guests, or for admin-only tabs', () => {
    const sensitive = tab({ isSensitive: true });
    expect(diffTabs([sensitive], [{ ...sensitive, visibleToAnonymous: false }])[0].caution).toBeNull();
    const logs = tab({ id: 'logs', isSensitive: true, visibleToAnonymous: false });
    expect(diffTabs([logs], [{ ...logs, visibleToAnonymous: true }])[0].caution).toBeNull();
  });

  it('cautions when the admin tab is switched off', () => {
    const admin = tab({ id: 'admin', label: 'Settings' });
    expect(diffTabs([admin], [{ ...admin, enabled: false }])[0].caution).toContain('Settings link');
    const other = tab({ id: 'tools' });
    expect(diffTabs([other], [{ ...other, enabled: false }])[0].caution).toBeNull();
  });
});

describe('nav search and filters', () => {
  const t = tab({ id: 'motion-copy', label: 'Motion Copy', path: '/motion', description: 'Copy a pose' });

  it('matches every word anywhere in label, id, path or description', () => {
    expect(matchesNavQuery(t, '')).toBe(true);
    expect(matchesNavQuery(t, '   ')).toBe(true);
    expect(matchesNavQuery(t, 'MOTION pose')).toBe(true);
    expect(matchesNavQuery(t, 'motion banana')).toBe(false);
  });

  it('matches tabs without a description', () => {
    expect(matchesNavQuery(tab(), 'undefined')).toBe(false);
  });

  it('filters by change, guest visibility, sensitivity and enabled state', () => {
    const sens = tab({ id: 's', isSensitive: true, enabled: true });
    const off = tab({ id: 'o', enabled: false });
    const changed = new Set(['s']);
    expect(matchesNavFilter(sens, 'all', changed, false)).toBe(true);
    expect(matchesNavFilter(sens, 'changed', changed, false)).toBe(true);
    expect(matchesNavFilter(off, 'changed', changed, false)).toBe(false);
    expect(matchesNavFilter(sens, 'guest-visible', changed, false)).toBe(false);
    expect(matchesNavFilter(sens, 'guest-hidden', changed, false)).toBe(true);
    expect(matchesNavFilter(sens, 'guest-visible', changed, true)).toBe(true);
    expect(matchesNavFilter(sens, 'sensitive', changed, true)).toBe(true);
    expect(matchesNavFilter(off, 'disabled', changed, true)).toBe(true);
    expect(matchesNavFilter(sens, 'disabled', changed, true)).toBe(false);
  });

  it('tabIcon falls back for unknown tabs', () => {
    expect(tabIcon('projects')).not.toBe(tabIcon('no-such-tab'));
    expect(tabIcon('no-such-tab')).toBe('📄');
  });
});

describe('parseUtc and ago', () => {
  it('treats a zoneless stamp as UTC and honours explicit zones', () => {
    expect(parseUtc('2026-03-01T10:00:00')).toBe(Date.UTC(2026, 2, 1, 10));
    expect(parseUtc('2026-03-01T10:00:00Z')).toBe(Date.UTC(2026, 2, 1, 10));
    expect(parseUtc('2026-03-01T10:00:00+02:00')).toBe(Date.UTC(2026, 2, 1, 8));
    expect(parseUtc('2026-03-01')).toBe(Date.UTC(2026, 2, 1));
  });

  it('is null for non-strings, blanks and garbage', () => {
    expect(parseUtc(undefined)).toBeNull();
    expect(parseUtc(12345)).toBeNull();
    expect(parseUtc('  ')).toBeNull();
    expect(parseUtc('not a date')).toBeNull();
  });

  it('ago steps through minutes, hours, days, months and years', () => {
    const now = Date.UTC(2026, 5, 1);
    expect(ago(null, now)).toBe('—');
    expect(ago(now - 30_000, now)).toBe('just now');
    expect(ago(now + 60_000, now)).toBe('just now');
    expect(ago(now - 5 * 60_000, now)).toBe('5m ago');
    expect(ago(now - 3 * 3_600_000, now)).toBe('3h ago');
    expect(ago(now - 10 * DAY_MS, now)).toBe('10d ago');
    expect(ago(now - 90 * DAY_MS, now)).toBe('3mo ago');
    expect(ago(now - 800 * DAY_MS, now)).toBe('2y ago');
  });
});

describe('parseStorageMb', () => {
  it('converts units to megabytes', () => {
    expect(parseStorageMb('~36 MB')).toBe(36);
    expect(parseStorageMb('2 GB')).toBe(2048);
    expect(parseStorageMb('512 kb')).toBe(0.5);
    expect(parseStorageMb('1 TB')).toBe(1024 * 1024);
    expect(parseStorageMb('~1,200 MB')).toBe(1200);
  });

  it('is zero for missing or unreadable text', () => {
    expect(parseStorageMb(null)).toBe(0);
    expect(parseStorageMb(undefined)).toBe(0);
    expect(parseStorageMb('unknown')).toBe(0);
    expect(parseStorageMb('12 bytes')).toBe(0);
  });
});

describe('scopes', () => {
  const now = Date.UTC(2026, 5, 1, 12);
  const iso = (daysAgo: number) => new Date(now - daysAgo * DAY_MS).toISOString();
  const item = (over: Partial<UserScopeItem> = {}): UserScopeItem => ({
    userId: 'u1', isGuest: false, displayName: 'Alpha', projectCount: 1, lastActiveUtc: iso(1), storageEstimate: '~1 MB', ...over,
  });
  const rows = (items: UserScopeItem[], staleDays = 30): ScopeRow[] => toScopeRows(items, now, staleDays);

  it('toScopeRows derives idle days, storage, search text and staleness', () => {
    const [guest, member, unknown] = rows([
      item({ userId: 'g', isGuest: true, displayName: 'Guest ABC', lastActiveUtc: iso(40), storageEstimate: '~2 MB' }),
      item({ userId: 'm', isGuest: false, lastActiveUtc: iso(40) }),
      item({ userId: 'n', isGuest: true, lastActiveUtc: null }),
    ]);
    expect(guest.idleDays).toBe(40);
    expect(guest.megabytes).toBe(2);
    expect(guest.search).toBe('guest abc g');
    expect(guest.stale).toBe(true);
    expect(member.stale).toBe(false);
    expect(unknown.lastMs).toBeNull();
    expect(unknown.idleDays).toBeNull();
    expect(unknown.stale).toBe(false);
  });

  it('clamps idle days to zero for a time in the future', () => {
    expect(rows([item({ lastActiveUtc: iso(-3) })])[0].idleDays).toBe(0);
  });

  it('filters by kind and staleness', () => {
    const all = rows([
      item({ userId: 'g1', isGuest: true, lastActiveUtc: iso(60) }),
      item({ userId: 'g2', isGuest: true, lastActiveUtc: iso(1) }),
      item({ userId: 'm1', isGuest: false, lastActiveUtc: iso(60) }),
    ]);
    const ids = (f: Parameters<typeof matchesScopeFilter>[1]) =>
      all.filter((r) => matchesScopeFilter(r, f)).map((r) => r.item.userId);
    expect(ids('all')).toEqual(['g1', 'g2', 'm1']);
    expect(ids('guest')).toEqual(['g1', 'g2']);
    expect(ids('registered')).toEqual(['m1']);
    expect(ids('stale')).toEqual(['g1']);
  });

  it('matchesActivity buckets by age and excludes unknown times except for "any"', () => {
    const [day, week, old, none] = rows([
      item({ lastActiveUtc: iso(0.5) }), item({ lastActiveUtc: iso(5) }), item({ lastActiveUtc: iso(45) }), item({ lastActiveUtc: null }),
    ]);
    expect(matchesActivity(day, 'day', now)).toBe(true);
    expect(matchesActivity(week, 'day', now)).toBe(false);
    expect(matchesActivity(week, 'week', now)).toBe(true);
    expect(matchesActivity(old, 'month', now)).toBe(false);
    expect(matchesActivity(old, 'older', now)).toBe(true);
    expect(matchesActivity(none, 'any', now)).toBe(true);
    for (const a of ['day', 'week', 'month', 'older'] as const) expect(matchesActivity(none, a, now)).toBe(false);
  });

  describe('sortScopes', () => {
    const data = rows([
      item({ userId: 'b', displayName: 'bravo', lastActiveUtc: iso(2), projectCount: 3, storageEstimate: '~5 MB' }),
      item({ userId: 'a', displayName: 'Alpha', lastActiveUtc: iso(9), projectCount: 3, storageEstimate: '~1 GB', isGuest: true }),
      item({ userId: 'c', displayName: 'Charlie', lastActiveUtc: null, projectCount: 1, storageEstimate: '' }),
    ]);
    const order = (key: Parameters<typeof sortScopes>[1]['key'], dir: 'asc' | 'desc') =>
      sortScopes(data, { key, dir }).map((r) => r.item.userId);

    it('puts unknown activity last in both directions', () => {
      expect(order('lastActive', 'desc')).toEqual(['b', 'a', 'c']);
      expect(order('lastActive', 'asc')).toEqual(['a', 'b', 'c']);
    });

    it('sorts names case-insensitively', () => {
      expect(order('name', 'asc')).toEqual(['a', 'b', 'c']);
      expect(order('name', 'desc')).toEqual(['c', 'b', 'a']);
    });

    it('breaks ties by user id regardless of direction', () => {
      expect(order('projects', 'desc')).toEqual(['a', 'b', 'c']);
      expect(order('projects', 'asc')).toEqual(['c', 'a', 'b']);
    });

    it('sorts by storage size and by type (members before guests ascending)', () => {
      expect(order('storage', 'desc')).toEqual(['a', 'b', 'c']);
      expect(order('type', 'asc')).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate its input and handles an empty list', () => {
      const before = data.map((r) => r.item.userId);
      sortScopes(data, { key: 'name', dir: 'desc' });
      expect(data.map((r) => r.item.userId)).toEqual(before);
      expect(sortScopes([], { key: 'name', dir: 'asc' })).toEqual([]);
    });
  });

  describe('purgePreview', () => {
    it('separates guaranteed from possible removals and ignores registered members', () => {
      const preview = purgePreview(rows([
        item({ userId: 'old', isGuest: true, projectCount: 4, lastActiveUtc: iso(100) }),
        item({ userId: 'new', isGuest: true, projectCount: 3, lastActiveUtc: iso(1) }),
        item({ userId: 'single', isGuest: true, projectCount: 1, lastActiveUtc: iso(1) }),
        item({ userId: 'nots', isGuest: true, projectCount: 2, lastActiveUtc: null }),
        item({ userId: 'member', isGuest: false, projectCount: 9, lastActiveUtc: iso(500) }),
      ]), 30, now);
      expect(preview.certainProjects).toBe(4);
      expect(preview.certainSessions).toBe(1);
      expect(preview.possibleProjects).toBe(2 + 2);
      expect(preview.possibleSessions).toBe(2);
      expect(preview.sample.map((r) => r.item.userId)).toEqual(['old']);
    });

    it('lists the five most idle affected sessions, oldest first', () => {
      const many = Array.from({ length: 7 }, (_, i) =>
        item({ userId: `g${i}`, isGuest: true, lastActiveUtc: iso(40 + i) }));
      const preview = purgePreview(rows(many), 30, now);
      expect(preview.certainSessions).toBe(7);
      expect(preview.sample.map((r) => r.item.userId)).toEqual(['g6', 'g5', 'g4', 'g3', 'g2']);
    });

    it('is all zeros for no rows', () => {
      expect(purgePreview([], 30, now)).toEqual({
        certainProjects: 0, certainSessions: 0, possibleProjects: 0, possibleSessions: 0, sample: [],
      });
    });
  });
});

describe('channels', () => {
  it('returns an empty list for null, undefined or empty input', () => {
    expect(toChannelRows(null)).toEqual([]);
    expect(toChannelRows(undefined)).toEqual([]);
    expect(toChannelRows([])).toEqual([]);
  });

  it('reads the server shape', () => {
    const [row] = toChannelRows([{
      channelId: 'UC1', channelTitle: ' My Channel ', channelHandle: '@mine', needsReconnect: false,
      thumbnailUrl: 'https://img.example/a.png', connectedAt: '2026-01-01T00:00:00', lastUploadAt: '2026-02-01T00:00:00',
    }]);
    expect(row).toMatchObject({
      channelId: 'UC1', title: 'My Channel', handle: '@mine', needsReconnect: false, status: 'Connected',
      thumbnail: 'https://img.example/a.png', connectedMs: Date.UTC(2026, 0, 1), lastActiveMs: Date.UTC(2026, 1, 1),
    });
    expect(row.search).toBe('my channel uc1 @mine ');
  });

  it('reads the typed-model shape and prefers lastUsedAt over lastUploadAt', () => {
    const [row] = toChannelRows([{
      id: 'row-1', channelId: 'UC2', ownerUserId: 'owner-1', status: 'Expired',
      lastUsedAt: '2026-03-01T00:00:00Z', lastUploadAt: '2026-01-01T00:00:00Z',
    }]);
    expect(row.key).toBe('row-1');
    expect(row.owner).toBe('owner-1');
    expect(row.needsReconnect).toBe(true);
    expect(row.status).toBe('Expired');
    expect(row.title).toBe('Untitled channel');
    expect(row.lastActiveMs).toBe(Date.UTC(2026, 2, 1));
  });

  it('treats a status of "connected" in any case as healthy', () => {
    expect(toChannelRows([{ status: 'CONNECTED' }])[0].needsReconnect).toBe(false);
  });

  it('drops non-https thumbnails and survives junk entries', () => {
    const rows = toChannelRows([
      { thumbnailUrl: 'http://img.example/a.png' },
      { thumbnailUrl: 'javascript:alert(1)' },
      null,
      'text',
      42,
    ]);
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.thumbnail === null)).toBe(true);
    expect(rows.every((r) => r.title === 'Untitled channel')).toBe(true);
  });

  it('keeps row keys unique when ids repeat', () => {
    const rows = toChannelRows([{ id: 'dup' }, { id: 'dup' }, { id: 'dup' }]);
    expect(new Set(rows.map((r) => r.key)).size).toBe(3);
  });

  describe('sortChannels', () => {
    const rows = toChannelRows([
      { id: 'a', channelTitle: 'beta', connectedAt: '2026-01-02T00:00:00Z', lastUsedAt: '2026-05-01T00:00:00Z' },
      { id: 'b', channelTitle: 'Alpha', connectedAt: '2026-01-01T00:00:00Z' },
      { id: 'c', channelTitle: 'alpha', connectedAt: '2026-01-01T00:00:00Z', lastUsedAt: '2026-06-01T00:00:00Z' },
    ]);
    const order = (key: Parameters<typeof sortChannels>[1]['key'], dir: 'asc' | 'desc') =>
      sortChannels(rows, { key, dir }).map((r) => r.key);

    it('sorts titles case-insensitively with key as tie-breaker', () => {
      expect(order('title', 'asc')).toEqual(['b', 'c', 'a']);
      expect(order('title', 'desc')).toEqual(['a', 'b', 'c']);
    });

    it('sorts by connection time with ties broken by key', () => {
      expect(order('connected', 'desc')).toEqual(['a', 'b', 'c']);
      expect(order('connected', 'asc')).toEqual(['b', 'c', 'a']);
    });

    it('treats an unknown last-active time as oldest', () => {
      expect(order('lastActive', 'desc')).toEqual(['c', 'a', 'b']);
      expect(order('lastActive', 'asc')).toEqual(['b', 'a', 'c']);
    });
  });
});
