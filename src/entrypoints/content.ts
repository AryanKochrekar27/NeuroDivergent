import { browser } from 'wxt/browser';
import { BionicReader } from '../engine/bionicReader';
import { generatePageCss, STYLE_ELEMENT_ID } from '../engine/cssGenerator';
import { ElementInspector } from '../engine/elementInspector';
import { OverlayManager } from '../engine/overlays';
import type { ContentStatusResponse, RuntimeMessage } from '../shared/messages';
import {
  getOrCreateSiteRule,
  loadAppState,
  normalizeHostname,
  resolveSiteState,
  subscribeAppState,
  updateAppState,
} from '../shared/storage';
import type { AppState, ElementRule } from '../shared/types';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  allFrames: false,
  main() {
    const hostname = normalizeHostname(window.location.href);
    if (!hostname) return;

    const bionic = new BionicReader();
    const overlays = new OverlayManager();
    let currentState: AppState | null = null;
    let styleEl: HTMLStyleElement | null = null;

    const ensureStyleEl = (): HTMLStyleElement => {
      if (styleEl && styleEl.isConnected) return styleEl;
      const existing = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
      if (existing) {
        styleEl = existing;
        return existing;
      }
      const el = document.createElement('style');
      el.id = STYLE_ELEMENT_ID;
      el.setAttribute('data-neurodivergent', '1');
      (document.head || document.documentElement).appendChild(el);
      styleEl = el;
      return el;
    };

    const applyState = (state: AppState) => {
      currentState = state;
      const resolved = resolveSiteState(state, window.location.href);

      // 1. CSS Layer
      const css = generatePageCss(resolved);
      if (css) {
        const el = ensureStyleEl();
        if (el.textContent !== css) el.textContent = css;
      } else if (styleEl) {
        styleEl.textContent = '';
      }

      // 2. DOM-dependent layers (Overlays & Bionic Reading)
      const applyDomFeatures = () => {
        if (!resolved.isActive) {
          bionic.restore();
          overlays.clear();
          return;
        }
        overlays.apply(resolved.settings);
        bionic.apply(
          resolved.settings.reading.bionicReading,
          resolved.settings.reading.bionicStrength,
        );
      };

      if (document.body) {
        applyDomFeatures();
      } else {
        document.addEventListener('DOMContentLoaded', applyDomFeatures, { once: true });
      }
    };

    const inspector = new ElementInspector({
      getExistingRule: (selector) => {
        const site = currentState?.siteRules[hostname];
        return site?.elementRules.find((r) => r.selector === selector);
      },
      onSaveRule: async (rule: ElementRule) => {
        await updateAppState((prev) => {
          const site = getOrCreateSiteRule(prev, hostname);
          const idx = site.elementRules.findIndex((r) => r.selector === rule.selector);
          if (idx >= 0) {
            site.elementRules[idx] = { ...rule, enabled: true };
          } else {
            site.elementRules.push({ ...rule, enabled: true });
          }
          site.updatedAt = Date.now();
          return {
            ...prev,
            siteRules: {
              ...prev.siteRules,
              [hostname]: site,
            },
          };
        });
      },
      onDeleteRuleBySelector: async (selector: string) => {
        await updateAppState((prev) => {
          const site = getOrCreateSiteRule(prev, hostname);
          site.elementRules = site.elementRules.filter((r) => r.selector !== selector);
          site.updatedAt = Date.now();
          return {
            ...prev,
            siteRules: {
              ...prev.siteRules,
              [hostname]: site,
            },
          };
        });
      },
      onExit: () => {
        if (currentState) applyState(currentState);
      },
    });

    // Initial load
    loadAppState().then(applyState).catch(() => {});

    // Live updates across tabs/popup/options
    subscribeAppState((next) => {
      applyState(next);
    });

    // Runtime messages from popup/background
    browser.runtime.onMessage.addListener((msg: unknown) => {
      const m = msg as RuntimeMessage;
      if (!m || typeof m.type !== 'string') return undefined;

      if (m.type === 'ND_TOGGLE_INSPECTOR') {
        const active = inspector.toggle();
        return Promise.resolve({ ok: true, inspectorActive: active });
      }
      if (m.type === 'ND_STOP_INSPECTOR') {
        inspector.stop();
        return Promise.resolve({ ok: true, inspectorActive: false });
      }
      if (m.type === 'ND_TOGGLE_TIMER') {
        overlays.toggleTimer();
        return Promise.resolve({ ok: true, timerRunning: overlays.isTimerRunning() });
      }
      if (m.type === 'ND_RESET_TIMER') {
        overlays.resetTimer();
        return Promise.resolve({ ok: true, timerRunning: false });
      }
      if (m.type === 'ND_GET_STATUS') {
        const resp: ContentStatusResponse = {
          ok: true,
          inspectorActive: inspector.isActive(),
          timerRunning: overlays.isTimerRunning(),
          bionicAppliedCount: bionic.getAppliedCount(),
          hostname,
        };
        return Promise.resolve(resp);
      }
      return undefined;
    });
  },
});
