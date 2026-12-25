import { browser } from 'wxt/browser';
import {
  BUILT_IN_PROFILES,
  cloneSettings,
  createInitialAppState,
  DEFAULT_PROFILE_SETTINGS,
} from './defaults';
import type {
  AppState,
  DeepPartial,
  ElementRule,
  ExportBundle,
  Profile,
  ProfileSettings,
  ResolvedSiteState,
  SiteRule,
} from './types';

export const STORAGE_KEY = 'neurodivergent_state_v1';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function deepMerge<T extends Record<string, any>>(
  base: T,
  override?: DeepPartial<T> | Record<string, any> | null,
): T {
  if (!override || !isPlainObject(override)) {
    return structuredCloneSafe(base);
  }
  const result: Record<string, any> = structuredCloneSafe(base);
  for (const key of Object.keys(override)) {
    const val = (override as Record<string, any>)[key];
    if (val === undefined) continue;
    if (isPlainObject(val) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], val);
    } else {
      result[key] = structuredCloneSafe(val);
    }
  }
  return result as T;
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export function normalizeHostname(urlOrHost: string): string {
  if (!urlOrHost) return '';
  try {
    if (urlOrHost.includes('://')) {
      const u = new URL(urlOrHost);
      if (!['http:', 'https:', 'file:'].includes(u.protocol)) return '';
      if (u.protocol === 'file:') return 'local-file';
      return u.hostname.toLowerCase();
    }
    return urlOrHost.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function isRestrictedUrl(url: string): boolean {
  if (!url) return true;
  return /^(chrome|chrome-extension|moz-extension|edge|about|devtools|view-source|chrome-search):/i.test(
    url,
  );
}

export function ensureBuiltInProfiles(profiles: Profile[]): Profile[] {
  const map = new Map<string, Profile>();
  for (const p of BUILT_IN_PROFILES) {
    map.set(p.id, {
      ...p,
      settings: cloneSettings(p.settings),
    });
  }
  for (const p of profiles || []) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
    const base = map.get(p.id);
    const mergedSettings = deepMerge(
      base ? base.settings : DEFAULT_PROFILE_SETTINGS,
      p.settings,
    );
    map.set(p.id, {
      id: p.id,
      name: p.name,
      description: p.description || '',
      emoji: p.emoji || '◇',
      isBuiltIn: base ? true : Boolean(p.isBuiltIn),
      updatedAt: Number(p.updatedAt) || 0,
      settings: mergedSettings,
    });
  }
  return Array.from(map.values());
}

export function sanitizeState(raw: unknown): AppState {
  const initial = createInitialAppState();
  if (!isPlainObject(raw)) return initial;

  const profiles = ensureBuiltInProfiles(
    Array.isArray(raw.profiles) ? (raw.profiles as Profile[]) : [],
  );
  const activeProfileId =
    typeof raw.activeProfileId === 'string' &&
    profiles.some((p) => p.id === raw.activeProfileId)
      ? raw.activeProfileId
      : 'default';

  const siteRules: Record<string, SiteRule> = {};
  if (isPlainObject(raw.siteRules)) {
    for (const [host, rule] of Object.entries(raw.siteRules)) {
      if (!isPlainObject(rule)) continue;
      const cleanHost = host.toLowerCase();
      siteRules[cleanHost] = {
        hostname: cleanHost,
        paused: Boolean(rule.paused),
        profileId:
          typeof rule.profileId === 'string' &&
          profiles.some((p) => p.id === rule.profileId)
            ? rule.profileId
            : undefined,
        customCss: typeof rule.customCss === 'string' ? rule.customCss : undefined,
        overrides: isPlainObject(rule.overrides)
          ? (rule.overrides as DeepPartial<ProfileSettings>)
          : undefined,
        elementRules: Array.isArray(rule.elementRules)
          ? (rule.elementRules as ElementRule[]).filter(
              (er) => er && typeof er.id === 'string' && typeof er.selector === 'string',
            )
          : [],
        updatedAt: Number(rule.updatedAt) || Date.now(),
      };
    }
  }

  return {
    schemaVersion: 1,
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
    activeProfileId,
    profiles,
    siteRules,
    globalOverrides: isPlainObject(raw.globalOverrides)
      ? (raw.globalOverrides as DeepPartial<ProfileSettings>)
      : {},
  };
}

export async function loadAppState(): Promise<AppState> {
  const res = await browser.storage.local.get(STORAGE_KEY);
  return sanitizeState(res[STORAGE_KEY]);
}

export async function saveAppState(state: AppState): Promise<void> {
  const clean = sanitizeState(state);
  await browser.storage.local.set({ [STORAGE_KEY]: clean });
}

export async function updateAppState(
  updater: (prev: AppState) => AppState,
): Promise<AppState> {
  const prev = await loadAppState();
  const next = sanitizeState(updater(prev));
  await saveAppState(next);
  return next;
}

export function subscribeAppState(callback: (next: AppState) => void): () => void {
  const listener = (
    changes: Record<string, { newValue?: unknown }>,
    areaName: string,
  ) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
    callback(sanitizeState(changes[STORAGE_KEY].newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

export function getOrCreateSiteRule(state: AppState, hostname: string): SiteRule {
  const key = hostname.toLowerCase();
  const existing = state.siteRules[key];
  if (existing) {
    return {
      ...existing,
      elementRules: [...existing.elementRules],
      overrides: existing.overrides ? structuredCloneSafe(existing.overrides) : undefined,
    };
  }
  return {
    hostname: key,
    paused: false,
    elementRules: [],
    updatedAt: Date.now(),
  };
}

export function resolveSiteState(
  state: AppState,
  urlOrHost: string,
): ResolvedSiteState {
  const restricted = urlOrHost.includes('://') && isRestrictedUrl(urlOrHost);
  const hostname = restricted ? '' : normalizeHostname(urlOrHost);
  const siteRule = hostname ? state.siteRules[hostname] ?? null : null;

  const profileId = siteRule?.profileId || state.activeProfileId;
  const profile =
    state.profiles.find((p) => p.id === profileId) ||
    state.profiles.find((p) => p.id === 'default') ||
    BUILT_IN_PROFILES[0];

  let settings = deepMerge(DEFAULT_PROFILE_SETTINGS, profile.settings);
  if (state.globalOverrides) {
    settings = deepMerge(settings, state.globalOverrides);
  }
  if (siteRule?.overrides) {
    settings = deepMerge(settings, siteRule.overrides);
  }
  if (siteRule?.customCss) {
    settings.clutter.customCss = [settings.clutter.customCss, siteRule.customCss]
      .filter(Boolean)
      .join('\n\n');
  }

  let pauseReason: ResolvedSiteState['pauseReason'] = null;
  if (restricted) {
    pauseReason = 'restricted-url';
  } else if (!state.enabled) {
    pauseReason = 'global-off';
  } else if (siteRule?.paused) {
    pauseReason = 'site-paused';
  }

  return {
    hostname,
    isActive: pauseReason === null,
    pauseReason,
    profile,
    settings,
    siteRule,
    elementRules: siteRule?.elementRules.filter((r) => r.enabled) ?? [],
  };
}

export function hasAnyVisualModification(resolved: ResolvedSiteState): boolean {
  if (!resolved.isActive) return false;
  const { sensory, clutter, reading, timer } = resolved.settings;
  if (resolved.elementRules.length > 0) return true;
  if (sensory.palette !== 'none') return true;
  if (sensory.saturation !== 100 || sensory.brightness !== 100 || sensory.contrast !== 100)
    return true;
  if (sensory.warmTint > 0 || sensory.reducedMotion) return true;
  if (sensory.fontFamily !== 'default' || sensory.fontScale !== 100) return true;
  if (sensory.lineHeight > 0 || sensory.letterSpacing > 0 || sensory.wordSpacing > 0)
    return true;
  if (sensory.paragraphMaxWidth > 0) return true;
  if (
    clutter.flattenCards ||
    clutter.muteBadges ||
    clutter.hideStickyBanners ||
    clutter.dimSidebars ||
    clutter.focusMainContent ||
    clutter.imageOpacity < 100 ||
    clutter.customCss.trim().length > 0
  )
    return true;
  if (reading.bionicReading || reading.readingRuler || reading.lineHighlight) return true;
  if (timer.enabled) return true;
  return false;
}

export function buildFullExport(state: AppState): ExportBundle {
  return {
    format: 'neurodivergent-export',
    schemaVersion: 1,
    kind: 'full',
    exportedAt: new Date().toISOString(),
    payload: sanitizeState(state),
  };
}

export function buildProfileExport(profile: Profile): ExportBundle {
  return {
    format: 'neurodivergent-export',
    schemaVersion: 1,
    kind: 'profile',
    exportedAt: new Date().toISOString(),
    payload: structuredCloneSafe(profile),
  };
}

export function buildSiteRuleExport(rule: SiteRule): ExportBundle {
  return {
    format: 'neurodivergent-export',
    schemaVersion: 1,
    kind: 'site-rule',
    exportedAt: new Date().toISOString(),
    payload: structuredCloneSafe(rule),
  };
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportBundle(text: string): ExportBundle {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!isPlainObject(parsed)) {
    throw new Error('Expected a JSON object exported by NeuroDivergent.');
  }
  if (parsed.format !== 'neurodivergent-export') {
    throw new Error('Missing NeuroDivergent export header.');
  }
  if (parsed.kind !== 'full' && parsed.kind !== 'profile' && parsed.kind !== 'site-rule') {
    throw new Error('Unsupported export bundle type.');
  }
  if (!isPlainObject(parsed.payload)) {
    throw new Error('Export bundle payload is missing or invalid.');
  }
  return parsed as unknown as ExportBundle;
}

export function applyImportBundle(
  current: AppState,
  bundle: ExportBundle,
  mode: 'merge' | 'replace',
): { nextState: AppState; summary: string } {
  if (bundle.kind === 'full') {
    const incoming = sanitizeState(bundle.payload);
    if (mode === 'replace') {
      return {
        nextState: incoming,
        summary: `Replaced settings with ${incoming.profiles.length} profiles and ${Object.keys(incoming.siteRules).length} site rules.`,
      };
    }
    const profileMap = new Map<string, Profile>();
    for (const p of current.profiles) profileMap.set(p.id, p);
    let addedProfiles = 0;
    for (const p of incoming.profiles) {
      if (p.isBuiltIn && profileMap.has(p.id)) {
        if (p.updatedAt > (profileMap.get(p.id)?.updatedAt || 0)) {
          profileMap.set(p.id, p);
        }
      } else {
        const exists = profileMap.has(p.id);
        profileMap.set(p.id, p);
        if (!exists) addedProfiles++;
      }
    }
    const mergedSites: Record<string, SiteRule> = { ...current.siteRules };
    let mergedSiteCount = 0;
    for (const [host, rule] of Object.entries(incoming.siteRules)) {
      mergedSites[host] = rule;
      mergedSiteCount++;
    }
    return {
      nextState: sanitizeState({
        ...current,
        profiles: Array.from(profileMap.values()),
        siteRules: mergedSites,
        globalOverrides: deepMerge(current.globalOverrides, incoming.globalOverrides),
      }),
      summary: `Merged ${addedProfiles} new custom profiles and ${mergedSiteCount} site rules.`,
    };
  }

  if (bundle.kind === 'profile') {
    const incoming = bundle.payload as Profile;
    if (!incoming.name || !isPlainObject(incoming.settings)) {
      throw new Error('Profile bundle is missing name or settings.');
    }
    const existingIds = new Set(current.profiles.map((p) => p.id));
    let newId = incoming.id || `custom-${Date.now()}`;
    if (existingIds.has(newId) && incoming.isBuiltIn) {
      newId = `custom-${Date.now()}`;
    }
    const profile: Profile = {
      id: newId,
      name: incoming.isBuiltIn ? `${incoming.name} (Imported)` : incoming.name,
      description: incoming.description || '',
      emoji: incoming.emoji || '◇',
      isBuiltIn: false,
      updatedAt: Date.now(),
      settings: deepMerge(DEFAULT_PROFILE_SETTINGS, incoming.settings),
    };
    const filtered = current.profiles.filter((p) => p.id !== profile.id);
    return {
      nextState: sanitizeState({
        ...current,
        profiles: [...filtered, profile],
      }),
      summary: `Imported profile “${profile.name}”.`,
    };
  }

  const incomingSite = bundle.payload as SiteRule;
  if (!incomingSite.hostname) {
    throw new Error('Site rule bundle is missing hostname.');
  }
  const host = incomingSite.hostname.toLowerCase();
  return {
    nextState: sanitizeState({
      ...current,
      siteRules: {
        ...current.siteRules,
        [host]: {
          ...incomingSite,
          hostname: host,
          updatedAt: Date.now(),
        },
      },
    }),
    summary: `Imported site rules for ${host}.`,
  };
}

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
