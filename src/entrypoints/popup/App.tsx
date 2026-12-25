import { useEffect, useMemo, useState } from 'react';
import { browser } from 'wxt/browser';
import {
  BookOpen,
  Download,
  MousePointerClick,
  Pause,
  Play,
  Power,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react';
import { PALETTE_PRESETS } from '../../shared/defaults';
import {
  buildFullExport,
  downloadJson,
  getOrCreateSiteRule,
  isRestrictedUrl,
  loadAppState,
  normalizeHostname,
  resolveSiteState,
  subscribeAppState,
  updateAppState,
} from '../../shared/storage';
import type { AppState, DeepPartial, PaletteId, ProfileSettings } from '../../shared/types';
import { ToggleRow } from '../../components/Controls';

const QUICK_PALETTES: { id: PaletteId; label: string; swatch: string }[] = [
  { id: 'none', label: 'Off', swatch: 'linear-gradient(135deg,#fff 45%,#d7d4c8 55%)' },
  { id: 'soft-paper', label: 'Paper', swatch: PALETTE_PRESETS['soft-paper'].colors.background },
  { id: 'warm-sand', label: 'Sand', swatch: PALETTE_PRESETS['warm-sand'].colors.background },
  { id: 'sage-calm', label: 'Sage', swatch: PALETTE_PRESETS['sage-calm'].colors.background },
  { id: 'slate-dark', label: 'Slate', swatch: PALETTE_PRESETS['slate-dark'].colors.background },
  { id: 'high-contrast', label: 'Contrast', swatch: PALETTE_PRESETS['high-contrast'].colors.background },
];

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [tabId, setTabId] = useState<number | null>(null);
  const [tabUrl, setTabUrl] = useState<string>('');
  const [scope, setScope] = useState<'site' | 'global'>('site');
  const [statusMsg, setStatusMsg] = useState<string>('');

  useEffect(() => {
    loadAppState().then(setState);
    browser.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => {
        if (tab?.id) setTabId(tab.id);
        if (tab?.url) setTabUrl(tab.url);
      })
      .catch(() => {});
    return subscribeAppState(setState);
  }, []);

  const restricted = !tabUrl || isRestrictedUrl(tabUrl);
  const hostname = useMemo(() => (restricted ? '' : normalizeHostname(tabUrl)), [restricted, tabUrl]);
  const resolved = useMemo(
    () => (state ? resolveSiteState(state, tabUrl) : null),
    [state, tabUrl],
  );

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2200);
  };

  if (!state || !resolved) {
    return (
      <div className="p-5 text-sm text-[#56665f]">Loading your calm workspace…</div>
    );
  }

  const effectiveScope: 'site' | 'global' = restricted ? 'global' : scope;

  const updateSetting = async (patch: DeepPartial<ProfileSettings>) => {
    const next = await updateAppState((prev) => {
      if (effectiveScope === 'site' && hostname) {
        const rule = getOrCreateSiteRule(prev, hostname);
        rule.overrides = {
          ...rule.overrides,
          sensory: { ...(rule.overrides?.sensory || {}), ...(patch.sensory || {}) },
          clutter: { ...(rule.overrides?.clutter || {}), ...(patch.clutter || {}) },
          reading: { ...(rule.overrides?.reading || {}), ...(patch.reading || {}) },
          timer: { ...(rule.overrides?.timer || {}), ...(patch.timer || {}) },
        };
        rule.updatedAt = Date.now();
        return {
          ...prev,
          siteRules: { ...prev.siteRules, [hostname]: rule },
        };
      }
      // Update active profile directly when in global scope
      const profiles = prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p;
        return {
          ...p,
          updatedAt: Date.now(),
          settings: {
            sensory: { ...p.settings.sensory, ...(patch.sensory || {}) } as ProfileSettings['sensory'],
            clutter: { ...p.settings.clutter, ...(patch.clutter || {}) } as ProfileSettings['clutter'],
            reading: { ...p.settings.reading, ...(patch.reading || {}) } as ProfileSettings['reading'],
            timer: { ...p.settings.timer, ...(patch.timer || {}) } as ProfileSettings['timer'],
          },
        };
      });
      return { ...prev, profiles };
    });
    setState(next);
  };

  const selectProfile = async (profileId: string) => {
    const next = await updateAppState((prev) => {
      if (effectiveScope === 'site' && hostname) {
        const rule = getOrCreateSiteRule(prev, hostname);
        rule.profileId = profileId;
        rule.overrides = undefined;
        rule.updatedAt = Date.now();
        return {
          ...prev,
          siteRules: { ...prev.siteRules, [hostname]: rule },
        };
      }
      return {
        ...prev,
        activeProfileId: profileId,
        globalOverrides: {},
      };
    });
    setState(next);
  };

  const toggleMaster = async () => {
    const next = await updateAppState((prev) => ({
      ...prev,
      enabled: !prev.enabled,
    }));
    setState(next);
  };

  const toggleSitePause = async () => {
    if (!hostname) return;
    const next = await updateAppState((prev) => {
      const rule = getOrCreateSiteRule(prev, hostname);
      rule.paused = !rule.paused;
      rule.updatedAt = Date.now();
      return {
        ...prev,
        siteRules: { ...prev.siteRules, [hostname]: rule },
      };
    });
    setState(next);
  };

  const resetCurrentSite = async () => {
    if (!hostname) return;
    const next = await updateAppState((prev) => {
      const copy = { ...prev.siteRules };
      delete copy[hostname];
      return { ...prev, siteRules: copy };
    });
    setState(next);
    flash('Cleared overrides for this site');
  };

  const launchInspector = async () => {
    if (!tabId || restricted) return;
    try {
      await browser.tabs.sendMessage(tabId, { type: 'ND_TOGGLE_INSPECTOR' });
      window.close();
    } catch {
      flash('Reload this tab first to activate the picker.');
    }
  };

  const openStudio = async () => {
    await browser.runtime.openOptionsPage();
    window.close();
  };

  const exportQuickBackup = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`neurodivergent-backup-${date}.json`, buildFullExport(state));
    flash('Exported settings JSON');
  };

  const s = resolved.settings;
  const customRuleCount = resolved.elementRules.length;
  const isSitePaused = resolved.pauseReason === 'site-paused';
  const hasSiteOverride = Boolean(
    resolved.siteRule &&
      (resolved.siteRule.profileId ||
        resolved.siteRule.overrides ||
        resolved.siteRule.customCss ||
        resolved.siteRule.elementRules.length > 0),
  );

  return (
    <div className="p-3.5 space-y-3">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icons/icon-48.png"
            alt="NeuroDivergent"
            className="w-8 h-8 rounded-lg shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-[14px] font-bold text-[#182520] leading-tight truncate">
              NeuroDivergent
            </h1>
            <p className="text-[11px] text-[#5e6e67] truncate">
              {restricted ? 'Open any website to adapt' : hostname}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleMaster}
          title={state.enabled ? 'Pause extension everywhere' : 'Resume extension'}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
            state.enabled
              ? 'bg-[#2f6f6a] text-white'
              : 'bg-[#d8d4c8] text-[#4c5a54]'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {state.enabled ? 'On' : 'Off'}
        </button>
      </header>

      {/* Site Control Bar */}
      {!restricted && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dbd7ca] bg-[#fcfbf7] px-2.5 py-2">
          <div className="inline-flex rounded-lg bg-[#ece8dc] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setScope('site')}
              className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                scope === 'site'
                  ? 'bg-[#fcfbf7] text-[#1c2924] shadow-xs'
                  : 'text-[#617069]'
              }`}
            >
              This site
            </button>
            <button
              type="button"
              onClick={() => setScope('global')}
              className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                scope === 'global'
                  ? 'bg-[#fcfbf7] text-[#1c2924] shadow-xs'
                  : 'text-[#617069]'
              }`}
            >
              All sites
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {hasSiteOverride && (
              <button
                type="button"
                onClick={resetCurrentSite}
                title="Reset this site's custom settings"
                className="p-1.5 rounded-lg text-[#5e6e67] hover:bg-[#ebe7dc] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleSitePause}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                isSitePaused
                  ? 'bg-[#efe1cd] text-[#844d1d]'
                  : 'bg-[#e7efeb] text-[#265a55]'
              }`}
            >
              {isSitePaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              {isSitePaused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </div>
      )}

      {/* Profile Selector */}
      <section className="rounded-2xl border border-[#dcd8cb] bg-[#fcfbf7] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11.5px] font-semibold uppercase tracking-wide text-[#5a6a63]">
            Profile ({effectiveScope === 'site' ? 'this site' : 'global'})
          </span>
          <span className="text-[11px] text-[#6d7c75]">{state.profiles.length} saved</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {state.profiles.map((p) => {
            const active = resolved.profile.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProfile(p.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[12px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2f6f6a] bg-[#e5f0ed] text-[#1a433f]'
                    : 'border-[#e0dcd0] bg-[#f8f6f0] text-[#35443e] hover:border-[#b9c7c0]'
                }`}
              >
                <span className="text-[13px] shrink-0">{p.emoji}</span>
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Palette Swatches */}
      <section className="rounded-2xl border border-[#dcd8cb] bg-[#fcfbf7] p-3">
        <div className="text-[11.5px] font-semibold uppercase tracking-wide text-[#5a6a63] mb-2">
          Calm Palette
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {QUICK_PALETTES.map((pal) => {
            const active = s.sensory.palette === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => updateSetting({ sensory: { palette: pal.id } })}
                className={`flex flex-col items-center gap-1 rounded-lg p-1 cursor-pointer transition-colors ${
                  active ? 'bg-[#e3efec] ring-1 ring-[#2f6f6a]' : 'hover:bg-[#f0ede4]'
                }`}
              >
                <span
                  className="w-6 h-6 rounded-full border border-black/15"
                  style={{ background: pal.swatch }}
                />
                <span className="text-[10px] font-medium text-[#3b4b44]">
                  {pal.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Toggles */}
      <section className="rounded-2xl border border-[#dcd8cb] bg-[#fcfbf7] p-1.5 divide-y divide-[#edeae0]">
        <ToggleRow
          checked={s.sensory.reducedMotion}
          onChange={(v) => updateSetting({ sensory: { reducedMotion: v } })}
          label="Reduced Motion"
          description="Pause animations & transitions"
        />
        <ToggleRow
          checked={s.clutter.flattenCards && s.clutter.muteBadges}
          onChange={(v) =>
            updateSetting({
              clutter: { flattenCards: v, muteBadges: v },
            })
          }
          label="Calm Dashboard Clutter"
          description="Flatten shadows & quiet badges"
        />
        <ToggleRow
          checked={s.reading.bionicReading}
          onChange={(v) => updateSetting({ reading: { bionicReading: v } })}
          label="Bionic Reading"
          description="Bold word starts for easier focus"
        />
        <ToggleRow
          checked={s.reading.readingRuler}
          onChange={(v) => updateSetting({ reading: { readingRuler: v } })}
          label="Reading Ruler"
          description="Horizontal focus band (Alt+Shift+R)"
        />
        <ToggleRow
          checked={s.timer.enabled}
          onChange={(v) => updateSetting({ timer: { enabled: v } })}
          label="Gentle Focus Timer"
          description="Draggable pill · zero loud alarms"
        />
      </section>

      {/* Element Picker Action */}
      <button
        type="button"
        disabled={restricted}
        onClick={launchInspector}
        className={`w-full flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
          restricted
            ? 'bg-[#dfdcd2] text-[#7a847f] cursor-not-allowed'
            : 'bg-[#2f6f6a] text-white hover:bg-[#265c57] cursor-pointer shadow-xs'
        }`}
      >
        <MousePointerClick className="w-4 h-4" />
        Pick & Customize Element on Page
        {customRuleCount > 0 && (
          <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
            {customRuleCount}
          </span>
        )}
      </button>

      {/* Footer Actions */}
      <footer className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={openStudio}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cfccc0] bg-[#fcfbf7] px-3 py-2 text-[12px] font-semibold text-[#1f302a] hover:bg-[#efece3] cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Open Full Studio
        </button>
        <button
          type="button"
          onClick={exportQuickBackup}
          title="Export all settings & profiles as JSON"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cfccc0] bg-[#fcfbf7] px-3 py-2 text-[12px] font-semibold text-[#1f302a] hover:bg-[#efece3] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </footer>

      {statusMsg ? (
        <div className="text-center text-[11.5px] font-medium text-[#2f6f6a]">
          {statusMsg}
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3 text-[10.5px] text-[#6d7c75]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> 100% Free & Local
          </span>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="w-3 h-3" /> No Account
          </span>
          <span className="inline-flex items-center gap-1">
            <Ruler className="w-3 h-3" /> <Timer className="w-3 h-3" /> Alt+Shift+E
          </span>
        </div>
      )}
    </div>
  );
}
