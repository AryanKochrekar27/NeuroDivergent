import { browser } from 'wxt/browser';
import {
  getOrCreateSiteRule,
  isRestrictedUrl,
  loadAppState,
  normalizeHostname,
  resolveSiteState,
  saveAppState,
  subscribeAppState,
  updateAppState,
} from '../shared/storage';
import type { AppState } from '../shared/types';

const MENU_TOGGLE_SITE = 'nd-toggle-site';
const MENU_PICK_ELEMENT = 'nd-pick-element';
const MENU_TOGGLE_RULER = 'nd-toggle-ruler';
const MENU_OPEN_STUDIO = 'nd-open-studio';

async function updateBadgeForTab(tabId?: number, url?: string, state?: AppState) {
  try {
    const appState = state ?? (await loadAppState());
    let targetTabId = tabId;
    let targetUrl = url;

    if (!targetTabId) {
      const [active] = await browser.tabs.query({ active: true, currentWindow: true });
      targetTabId = active?.id;
      targetUrl = active?.url;
    }

    if (!targetTabId) return;

    if (!appState.enabled) {
      await browser.action.setBadgeText({ tabId: targetTabId, text: 'OFF' });
      await browser.action.setBadgeBackgroundColor({ tabId: targetTabId, color: '#6b7280' });
      return;
    }

    if (!targetUrl || isRestrictedUrl(targetUrl)) {
      await browser.action.setBadgeText({ tabId: targetTabId, text: '' });
      return;
    }

    const resolved = resolveSiteState(appState, targetUrl);
    if (resolved.pauseReason === 'site-paused') {
      await browser.action.setBadgeText({ tabId: targetTabId, text: '||' });
      await browser.action.setBadgeBackgroundColor({ tabId: targetTabId, color: '#b47a3e' });
    } else if (resolved.profile.id !== 'default' || resolved.elementRules.length > 0) {
      await browser.action.setBadgeText({ tabId: targetTabId, text: 'ON' });
      await browser.action.setBadgeBackgroundColor({ tabId: targetTabId, color: '#2f6f6a' });
    } else {
      await browser.action.setBadgeText({ tabId: targetTabId, text: '' });
    }
  } catch {
    // Tab might have closed or be restricted
  }
}

async function sendToActiveTab(message: Record<string, unknown>) {
  const [active] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!active?.id || !active.url || isRestrictedUrl(active.url)) return;
  try {
    await browser.tabs.sendMessage(active.id, message);
  } catch {
    // Content script not ready (e.g. tab opened prior to install)
  }
}

async function setupContextMenus() {
  try {
    await browser.contextMenus.removeAll();
  } catch {
    // ignore if no menus yet
  }
  browser.contextMenus.create({
    id: MENU_PICK_ELEMENT,
    title: 'Customize element on this page',
    contexts: ['all'],
  });
  browser.contextMenus.create({
    id: MENU_TOGGLE_RULER,
    title: 'Toggle reading ruler',
    contexts: ['all'],
  });
  browser.contextMenus.create({
    id: MENU_TOGGLE_SITE,
    title: 'Pause / resume on this site',
    contexts: ['all'],
  });
  browser.contextMenus.create({
    id: 'nd-sep',
    type: 'separator',
    contexts: ['all'],
  });
  browser.contextMenus.create({
    id: MENU_OPEN_STUDIO,
    title: 'Open NeuroDivergent Studio',
    contexts: ['all'],
  });
}

async function toggleSitePause(url?: string) {
  if (!url || isRestrictedUrl(url)) return;
  const host = normalizeHostname(url);
  if (!host) return;
  const next = await updateAppState((prev) => {
    const rule = getOrCreateSiteRule(prev, host);
    rule.paused = !rule.paused;
    rule.updatedAt = Date.now();
    return {
      ...prev,
      siteRules: {
        ...prev.siteRules,
        [host]: rule,
      },
    };
  });
  await updateBadgeForTab(undefined, url, next);
}

async function toggleRulerForSite(url?: string) {
  if (!url || isRestrictedUrl(url)) return;
  const host = normalizeHostname(url);
  if (!host) return;
  await updateAppState((prev) => {
    const resolved = resolveSiteState(prev, url);
    const rule = getOrCreateSiteRule(prev, host);
    const currentRuler = resolved.settings.reading.readingRuler;
    rule.overrides = {
      ...rule.overrides,
      reading: {
        ...(rule.overrides?.reading || {}),
        readingRuler: !currentRuler,
      },
    };
    rule.updatedAt = Date.now();
    return {
      ...prev,
      siteRules: {
        ...prev.siteRules,
        [host]: rule,
      },
    };
  });
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async () => {
    const state = await loadAppState();
    await saveAppState(state);
    await setupContextMenus();
    await updateBadgeForTab(undefined, undefined, state);
  });

  void setupContextMenus();

  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === MENU_PICK_ELEMENT) {
      await sendToActiveTab({ type: 'ND_TOGGLE_INSPECTOR' });
    } else if (info.menuItemId === MENU_TOGGLE_RULER) {
      await toggleRulerForSite(tab?.url);
    } else if (info.menuItemId === MENU_TOGGLE_SITE) {
      await toggleSitePause(tab?.url);
    } else if (info.menuItemId === MENU_OPEN_STUDIO) {
      await browser.runtime.openOptionsPage();
    }
  });

  browser.commands.onCommand.addListener(async (command) => {
    const [active] = await browser.tabs.query({ active: true, currentWindow: true });
    if (command === 'toggle-enabled') {
      await toggleSitePause(active?.url);
    } else if (command === 'toggle-inspector') {
      await sendToActiveTab({ type: 'ND_TOGGLE_INSPECTOR' });
    } else if (command === 'toggle-ruler') {
      await toggleRulerForSite(active?.url);
    }
  });

  browser.tabs.onActivated.addListener(async ({ tabId }) => {
    try {
      const tab = await browser.tabs.get(tabId);
      await updateBadgeForTab(tabId, tab.url);
    } catch {
      // ignore
    }
  });

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' || changeInfo.url) {
      await updateBadgeForTab(tabId, tab.url);
    }
  });

  subscribeAppState(async (next) => {
    await updateBadgeForTab(undefined, undefined, next);
  });
});
