import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Globe,
  Keyboard,
  Layers,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { SectionCard, SliderRow, ToggleRow } from '../../components/Controls';
import {
  cloneSettings,
  createInitialAppState,
  FONT_OPTIONS,
  PALETTE_PRESETS,
} from '../../shared/defaults';
import {
  applyImportBundle,
  buildFullExport,
  buildProfileExport,
  createId,
  downloadJson,
  loadAppState,
  parseImportBundle,
  saveAppState,
  subscribeAppState,
  updateAppState,
} from '../../shared/storage';
import type {
  AppState,
  FontFamilyId,
  PaletteColors,
  PaletteId,
  Profile,
  ProfileSettings,
  SiteRule,
  TimerPosition,
} from '../../shared/types';
import { SiteRulesTab } from './SiteRulesTab';
import { StudioPreview } from './StudioPreview';

type TabId = 'profiles' | 'sensory' | 'clutter' | 'reading' | 'sites' | 'backup';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'profiles', label: 'Profiles', icon: Layers },
  { id: 'sensory', label: 'Sensory & Type', icon: Palette },
  { id: 'clutter', label: 'Clutter & Layout', icon: SlidersHorizontal },
  { id: 'reading', label: 'Reading & Timer', icon: BookOpen },
  { id: 'sites', label: 'Sites & Elements', icon: Globe },
  { id: 'backup', label: 'Export / Import', icon: ShieldCheck },
];

const PALETTE_LIST: PaletteId[] = [
  'none',
  'soft-paper',
  'warm-sand',
  'sage-calm',
  'slate-dark',
  'high-contrast',
  'custom',
];

function renderBionicSample(text: string, strength: number, restOpacity: number) {
  return text.split(/(\s+)/).map((chunk, i) => {
    if (!/[A-Za-z]{2,}/.test(chunk)) return <span key={i}>{chunk}</span>;
    const match = chunk.match(/^([A-Za-z]+)(.*)$/);
    if (!match) return <span key={i}>{chunk}</span>;
    const [, word, tail] = match;
    const boldLen = Math.max(1, Math.ceil((word.length * strength) / 100));
    return (
      <span key={i}>
        <strong className="font-bold">{word.slice(0, boldLen)}</strong>
        <span style={{ opacity: restOpacity / 100 }}>{word.slice(boldLen)}</span>
        {tail}
      </span>
    );
  });
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('profiles');
  const [editingProfileId, setEditingProfileId] = useState<string>('default');
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [showPreview, setShowPreview] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    loadAppState().then((s) => {
      setState(s);
      setEditingProfileId(s.activeProfileId);
    });
    return subscribeAppState(setState);
  }, []);

  const notify = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#5e6e67]">
        Loading NeuroDivergent Studio…
      </div>
    );
  }

  const editingProfile =
    state.profiles.find((p) => p.id === editingProfileId) ||
    state.profiles.find((p) => p.id === state.activeProfileId) ||
    state.profiles[0];

  const updateProfileSettings = async (
    updater: (settings: ProfileSettings) => ProfileSettings,
  ) => {
    const next = await updateAppState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === editingProfile.id
          ? {
              ...p,
              updatedAt: Date.now(),
              settings: updater(cloneSettings(p.settings)),
            }
          : p,
      ),
    }));
    setState(next);
  };

  const updateProfileMeta = async (patch: Partial<Pick<Profile, 'name' | 'description' | 'emoji'>>) => {
    const next = await updateAppState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === editingProfile.id ? { ...p, ...patch, updatedAt: Date.now() } : p,
      ),
    }));
    setState(next);
  };

  const activateProfile = async (id: string) => {
    const next = await updateAppState((prev) => ({
      ...prev,
      activeProfileId: id,
    }));
    setState(next);
    setEditingProfileId(id);
    notify('Updated global active profile');
  };

  const createCustomProfile = async (source?: Profile) => {
    const id = createId('profile');
    const newProfile: Profile = {
      id,
      name: source ? `${source.name} Copy` : 'My Custom Profile',
      description: source
        ? source.description
        : 'Personalized comfort & focus setup.',
      emoji: source ? source.emoji : '◇',
      isBuiltIn: false,
      updatedAt: Date.now(),
      settings: cloneSettings(source ? source.settings : editingProfile.settings),
    };
    const next = await updateAppState((prev) => ({
      ...prev,
      profiles: [...prev.profiles, newProfile],
      activeProfileId: id,
    }));
    setState(next);
    setEditingProfileId(id);
    notify(`Created “${newProfile.name}”`);
  };

  const deleteProfile = async (id: string) => {
    const target = state.profiles.find((p) => p.id === id);
    if (!target || target.isBuiltIn) return;
    const next = await updateAppState((prev) => {
      const remaining = prev.profiles.filter((p) => p.id !== id);
      return {
        ...prev,
        profiles: remaining,
        activeProfileId:
          prev.activeProfileId === id ? 'default' : prev.activeProfileId,
      };
    });
    setState(next);
    setEditingProfileId('default');
    notify(`Deleted “${target.name}”`);
  };

  const handleUpdateSite = async (
    hostname: string,
    updater: (rule: SiteRule) => SiteRule,
  ) => {
    const next = await updateAppState((prev) => {
      const existing = prev.siteRules[hostname];
      if (!existing) return prev;
      const updated = updater({
        ...existing,
        elementRules: [...existing.elementRules],
      });
      updated.updatedAt = Date.now();
      return {
        ...prev,
        siteRules: {
          ...prev.siteRules,
          [hostname]: updated,
        },
      };
    });
    setState(next);
  };

  const handleDeleteSite = async (hostname: string) => {
    const next = await updateAppState((prev) => {
      const copy = { ...prev.siteRules };
      delete copy[hostname];
      return { ...prev, siteRules: copy };
    });
    setState(next);
    notify(`Removed rules for ${hostname}`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = parseImportBundle(text);
      const { nextState, summary } = applyImportBundle(state, bundle, importMode);
      await saveAppState(nextState);
      setState(nextState);
      notify(summary);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed.', 'err');
    }
  };

  const handleFactoryReset = async () => {
    const confirmed = window.confirm(
      'Reset all custom profiles, site rules, and element customizations to defaults? Consider exporting a JSON backup first.',
    );
    if (!confirmed) return;
    const fresh = createInitialAppState();
    await saveAppState(fresh);
    setState(fresh);
    setEditingProfileId('default');
    notify('All settings reset to defaults');
  };

  const ps = editingProfile.settings;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#dcd8cb] bg-[#efece2] p-5 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <img
            src="/icons/icon-128.png"
            alt="NeuroDivergent"
            className="w-10 h-10 rounded-xl shadow-xs"
          />
          <div>
            <h1 className="text-[16px] font-bold text-[#172520] leading-tight">
              NeuroDivergent
            </h1>
            <p className="text-[11.5px] text-[#5a6b64]">
              Personal UI Studio · Local
            </p>
          </div>
        </div>

        {/* Currently Editing Profile Switcher */}
        <div className="rounded-xl border border-[#d6d2c5] bg-[#fcfbf7] p-2.5">
          <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5d6d66] mb-1">
            Editing Profile
          </div>
          <select
            value={editingProfile.id}
            onChange={(e) => setEditingProfileId(e.target.value)}
            className="w-full rounded-lg border border-[#d5d1c4] bg-[#f7f4ec] px-2 py-1.5 text-[12.5px] font-medium text-[#1b2923]"
          >
            {state.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.name} {p.id === state.activeProfileId ? '• Active' : ''}
              </option>
            ))}
          </select>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2f6f6a] text-white shadow-xs'
                    : 'text-[#31423b] hover:bg-[#e4e0d4]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden lg:block rounded-xl border border-[#d6d2c5] bg-[#e9f0ec] p-3 text-[11.5px] text-[#355249] leading-relaxed">
          <div className="font-semibold mb-1">Free & 100% Private</div>
          Zero servers, accounts, or tracking. Every change stays on your device and exports cleanly to JSON.
        </div>
      </aside>

      {/* Main Content + Sticky Live Side Preview */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
      <main className="flex-1 p-5 lg:p-8 max-w-3xl w-full mx-auto space-y-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold text-[#172520]">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-[13px] text-[#5d6e67]">
              Editing{' '}
              <span className="font-semibold text-[#2a5c57]">
                {editingProfile.emoji} {editingProfile.name}
              </span>
              {editingProfile.id === state.activeProfileId
                ? ' (currently active globally)'
                : ' (saved profile)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {editingProfile.id !== state.activeProfileId && activeTab !== 'sites' && activeTab !== 'backup' && (
              <button
                type="button"
                onClick={() => activateProfile(editingProfile.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6f6a] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#255954] cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Set Active
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              title={showPreview ? 'Hide live preview panel' : 'Show live preview panel'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfccc0] bg-[#fcfbf7] px-3 py-2 text-[12.5px] font-semibold text-[#23352f] hover:bg-[#ece8dc] cursor-pointer"
            >
              {showPreview ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
              {showPreview ? 'Hide Preview' : 'Show Preview'}
            </button>
          </div>
        </div>

        {/* PROFILES TAB */}
        {activeTab === 'profiles' && (
          <div className="space-y-4">
            <SectionCard
              title="Your Profiles"
              subtitle="One-click starting points tailored for different sensory, focus, and reading needs. Duplicate any profile to build your own."
              action={
                <button
                  type="button"
                  onClick={() => createCustomProfile()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6f6a] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#255954] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Profile
                </button>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {state.profiles.map((p) => {
                  const isActive = p.id === state.activeProfileId;
                  const isEditing = p.id === editingProfile.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setEditingProfileId(p.id)}
                      className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                        isEditing
                          ? 'border-[#2f6f6a] bg-[#e9f2ef]'
                          : 'border-[#ddd9cd] bg-white hover:border-[#b7c8c1]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[15px]">{p.emoji}</span>
                            <span className="font-semibold text-[13.5px] text-[#1b2923] truncate">
                              {p.name}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#5c6c65] mt-1 leading-snug">
                            {p.description}
                          </p>
                        </div>
                        {isActive && (
                          <span className="shrink-0 rounded-full bg-[#2f6f6a] px-2 py-0.5 text-[10px] font-semibold text-white">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              activateProfile(p.id);
                            }}
                            className="rounded-lg bg-[#2f6f6a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#255954] cursor-pointer"
                          >
                            Use Globally
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            createCustomProfile(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d0ccc0] bg-[#f8f6f0] px-2 py-1 text-[11px] font-semibold text-[#2d3e38] hover:bg-[#ebe7dc] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadJson(
                              `neurodivergent-profile-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                              buildProfileExport(p),
                            );
                            notify(`Exported profile “${p.name}”`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d0ccc0] bg-[#f8f6f0] px-2 py-1 text-[11px] font-semibold text-[#2d3e38] hover:bg-[#ebe7dc] cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          Export
                        </button>
                        {!p.isBuiltIn && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteProfile(p.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#e3c3c1] bg-[#f9eceb] px-2 py-1 text-[11px] font-semibold text-[#9a322e] hover:bg-[#f2dada] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>

            {!editingProfile.isBuiltIn && (
              <SectionCard
                title="Customize Profile Details"
                subtitle="Rename your custom profile or change its symbol and description."
              >
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#55665f] mb-1">
                      Symbol
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={editingProfile.emoji}
                      onChange={(e) => updateProfileMeta({ emoji: e.target.value })}
                      className="w-full rounded-xl border border-[#cfccc0] bg-white px-3 py-2 text-[14px] text-center"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-[11.5px] font-semibold text-[#55665f] mb-1">
                      Profile Name
                    </label>
                    <input
                      type="text"
                      value={editingProfile.name}
                      onChange={(e) => updateProfileMeta({ name: e.target.value })}
                      className="w-full rounded-xl border border-[#cfccc0] bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-[11.5px] font-semibold text-[#55665f] mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={editingProfile.description}
                      onChange={(e) =>
                        updateProfileMeta({ description: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#cfccc0] bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>
              </SectionCard>
            )}
          </div>
        )}

        {/* SENSORY & TYPOGRAPHY TAB */}
        {activeTab === 'sensory' && (
          <div className="space-y-4">
            <SectionCard title="Color Palette" subtitle="Replace harsh whites and jarring backgrounds with calm, accessible tones.">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {PALETTE_LIST.map((pid) => {
                  const active = ps.sensory.palette === pid;
                  const meta =
                    pid === 'none'
                      ? { name: 'Site Default', bg: '#ffffff', text: '#222' }
                      : pid === 'custom'
                        ? {
                            name: 'Custom Colors',
                            bg: ps.sensory.customColors.background,
                            text: ps.sensory.customColors.text,
                          }
                        : {
                            name: PALETTE_PRESETS[pid].name,
                            bg: PALETTE_PRESETS[pid].colors.background,
                            text: PALETTE_PRESETS[pid].colors.text,
                          };
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() =>
                        updateProfileSettings((s) => ({
                          ...s,
                          sensory: { ...s.sensory, palette: pid },
                        }))
                      }
                      className={`rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                        active
                          ? 'border-[#2f6f6a] ring-2 ring-[#2f6f6a]/25'
                          : 'border-[#d6d2c5] hover:border-[#b4c2bc]'
                      }`}
                    >
                      <div
                        className="h-7 rounded-lg border border-black/10 mb-1.5 flex items-center px-2 text-[11px] font-bold"
                        style={{ backgroundColor: meta.bg, color: meta.text }}
                      >
                        Aa
                      </div>
                      <div className="text-[12px] font-semibold text-[#1d2b25]">
                        {meta.name}
                      </div>
                    </button>
                  );
                })}
              </div>

              {ps.sensory.palette === 'custom' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 mt-2 border-t border-[#e7e4da]">
                  {(
                    [
                      ['background', 'Background'],
                      ['surface', 'Cards / Panels'],
                      ['text', 'Primary Text'],
                      ['mutedText', 'Muted Text'],
                      ['accent', 'Links / Accent'],
                      ['border', 'Borders'],
                    ] as [keyof PaletteColors, string][]
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-[12px] text-[#354640]">
                      <input
                        type="color"
                        value={ps.sensory.customColors[key]}
                        onChange={(e) =>
                          updateProfileSettings((s) => ({
                            ...s,
                            sensory: {
                              ...s.sensory,
                              customColors: {
                                ...s.sensory.customColors,
                                [key]: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-8 h-8 rounded-lg border border-[#ccc] cursor-pointer"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Visual Comfort Filters" subtitle="Soften visual intensity without breaking dashboard modals or menus.">
              <SliderRow
                label="Color Saturation"
                min={0}
                max={150}
                value={ps.sensory.saturation}
                displayValue={`${ps.sensory.saturation}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, saturation: v },
                  }))
                }
              />
              <SliderRow
                label="Brightness"
                min={60}
                max={130}
                value={ps.sensory.brightness}
                displayValue={`${ps.sensory.brightness}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, brightness: v },
                  }))
                }
              />
              <SliderRow
                label="Contrast"
                min={75}
                max={140}
                value={ps.sensory.contrast}
                displayValue={`${ps.sensory.contrast}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, contrast: v },
                  }))
                }
              />
              <SliderRow
                label="Warm Blue-Light Tint"
                min={0}
                max={45}
                value={ps.sensory.warmTint}
                displayValue={`${ps.sensory.warmTint}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, warmTint: v },
                  }))
                }
              />
              <ToggleRow
                checked={ps.sensory.reducedMotion}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, reducedMotion: v },
                  }))
                }
                label="Reduced Motion"
                description="Pause CSS animations, spinners, pulsing cues, and smooth-scroll jumps."
              />
            </SectionCard>

            <SectionCard title="Typography & Spacing" subtitle="Readable fonts and open spacing ideal for dyslexia, ADHD, and tired eyes.">
              <div className="px-3 pb-2">
                <label className="block text-[12.5px] font-medium text-[#1d2a25] mb-1.5">
                  Font Family
                </label>
                <select
                  value={ps.sensory.fontFamily}
                  onChange={(e) =>
                    updateProfileSettings((s) => ({
                      ...s,
                      sensory: {
                        ...s.sensory,
                        fontFamily: e.target.value as FontFamilyId,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-[#cfccc0] bg-white px-3 py-2 text-[13px]"
                >
                  {(Object.keys(FONT_OPTIONS) as FontFamilyId[]).map((fid) => (
                    <option key={fid} value={fid}>
                      {FONT_OPTIONS[fid].name} — {FONT_OPTIONS[fid].hint}
                    </option>
                  ))}
                </select>
              </div>
              <SliderRow
                label="Font Scale"
                min={85}
                max={150}
                value={ps.sensory.fontScale}
                displayValue={`${ps.sensory.fontScale}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, fontScale: v },
                  }))
                }
              />
              <SliderRow
                label="Line Height"
                min={0}
                max={2.4}
                step={0.05}
                value={ps.sensory.lineHeight}
                displayValue={ps.sensory.lineHeight === 0 ? 'Default' : `${ps.sensory.lineHeight.toFixed(2)}×`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, lineHeight: v },
                  }))
                }
              />
              <SliderRow
                label="Letter Spacing"
                min={0}
                max={0.16}
                step={0.01}
                value={ps.sensory.letterSpacing}
                displayValue={ps.sensory.letterSpacing === 0 ? 'Default' : `+${ps.sensory.letterSpacing.toFixed(2)}em`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, letterSpacing: v },
                  }))
                }
              />
              <SliderRow
                label="Word Spacing"
                min={0}
                max={0.45}
                step={0.02}
                value={ps.sensory.wordSpacing}
                displayValue={ps.sensory.wordSpacing === 0 ? 'Default' : `+${ps.sensory.wordSpacing.toFixed(2)}em`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, wordSpacing: v },
                  }))
                }
              />
              <SliderRow
                label="Max Paragraph Width"
                min={0}
                max={100}
                step={2}
                value={ps.sensory.paragraphMaxWidth}
                displayValue={ps.sensory.paragraphMaxWidth === 0 ? 'Full' : `${ps.sensory.paragraphMaxWidth}ch`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    sensory: { ...s.sensory, paragraphMaxWidth: v },
                  }))
                }
              />
            </SectionCard>
          </div>
        )}

        {/* CLUTTER & LAYOUT TAB */}
        {activeTab === 'clutter' && (
          <div className="space-y-4">
            <SectionCard title="Dashboard Simplifier" subtitle="Calm visually dense SaaS apps, project boards, and analytics dashboards.">
              <ToggleRow
                checked={ps.clutter.flattenCards}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, flattenCards: v },
                  }))
                }
                label="Flatten Harsh Cards & Shadows"
                description="Remove drop shadows and text shadows for a quieter flat layout."
              />
              <ToggleRow
                checked={ps.clutter.muteBadges}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, muteBadges: v },
                  }))
                }
                label="Mute Notification Badges & Dots"
                description="Desaturate and soften red unread counters, badges, and pulsing indicators."
              />
              <ToggleRow
                checked={ps.clutter.hideStickyBanners}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, hideStickyBanners: v },
                  }))
                }
                label="Hide Cookie, Promo & Chat Overlays"
                description="Suppress common floating announcement bars, newsletter prompts, and chat bubbles."
              />
              <ToggleRow
                checked={ps.clutter.dimSidebars}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, dimSidebars: v },
                  }))
                }
                label="Dim Sidebars Until Hovered"
                description="Gently fade side navigation panels until you move your pointer over them."
              />
              <ToggleRow
                checked={ps.clutter.focusMainContent}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, focusMainContent: v },
                  }))
                }
                label="Spotlight Main Content Area"
                description="Keep focus on <main> while softening top headers, footers, and chrome."
              />
              <SliderRow
                label="Image & Media Opacity"
                min={20}
                max={100}
                value={ps.clutter.imageOpacity}
                displayValue={`${ps.clutter.imageOpacity}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, imageOpacity: v },
                  }))
                }
                hint="Hover any image or video to briefly view it at 100%."
              />
            </SectionCard>

            <SectionCard title="Profile Custom CSS" subtitle="Optional advanced styling applied whenever this profile is active.">
              <textarea
                rows={6}
                value={ps.clutter.customCss}
                onChange={(e) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    clutter: { ...s.clutter, customCss: e.target.value },
                  }))
                }
                placeholder={`/* Example: soften table borders */\ntable, td, th {\n  border-color: #d6d2c5 !important;\n}`}
                className="w-full rounded-xl border border-[#d2cec1] bg-white p-3 font-mono text-[12px] text-[#1c2924]"
              />
            </SectionCard>
          </div>
        )}

        {/* READING & TIMER TAB */}
        {activeTab === 'reading' && (
          <div className="space-y-4">
            <SectionCard title="Bionic Reading" subtitle="Bold the leading characters of words so your eyes anchor smoothly across lines.">
              <ToggleRow
                checked={ps.reading.bionicReading}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, bionicReading: v },
                  }))
                }
                label="Enable Bionic Reading"
                description="Reversible & SPA-safe — skips code blocks, inputs, buttons, and editors."
              />
              <SliderRow
                label="Fixation Strength"
                min={25}
                max={65}
                value={ps.reading.bionicStrength}
                displayValue={`${ps.reading.bionicStrength}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, bionicStrength: v },
                  }))
                }
              />
              <SliderRow
                label="Remaining Letters Opacity"
                min={55}
                max={100}
                value={ps.reading.bionicRestOpacity}
                displayValue={`${ps.reading.bionicRestOpacity}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, bionicRestOpacity: v },
                  }))
                }
              />
              <div className="mt-2 rounded-xl border border-[#dfdace] bg-[#f7f4ec] p-3.5 text-[14px] leading-relaxed text-[#1d2a25]">
                {renderBionicSample(
                  'Sample: Breaking down dense project boards becomes calmer when your eyes naturally jump from fixation point to fixation point.',
                  ps.reading.bionicStrength,
                  ps.reading.bionicRestOpacity,
                )}
              </div>
            </SectionCard>

            <SectionCard title="Reading Ruler & Line Highlight" subtitle="Track lines effortlessly with your mouse or Alt+Up / Alt+Down.">
              <ToggleRow
                checked={ps.reading.readingRuler}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, readingRuler: v },
                  }))
                }
                label="Reading Ruler Overlay"
                description="Softly dims everything above and below your active line."
              />
              <SliderRow
                label="Ruler Height"
                min={24}
                max={140}
                value={ps.reading.rulerHeight}
                displayValue={`${ps.reading.rulerHeight}px`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, rulerHeight: v },
                  }))
                }
              />
              <SliderRow
                label="Mask Opacity"
                min={10}
                max={80}
                value={ps.reading.rulerOpacity}
                displayValue={`${ps.reading.rulerOpacity}%`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, rulerOpacity: v },
                  }))
                }
              />
              <div className="flex items-center gap-3 px-3 py-1.5 text-[12.5px]">
                <span className="font-medium text-[#1d2a25]">Ruler Accent Color</span>
                <input
                  type="color"
                  value={ps.reading.rulerTint}
                  onChange={(e) =>
                    updateProfileSettings((s) => ({
                      ...s,
                      reading: { ...s.reading, rulerTint: e.target.value },
                    }))
                  }
                  className="w-8 h-8 rounded-lg border border-[#ccc] cursor-pointer"
                />
              </div>
              <ToggleRow
                checked={ps.reading.lineHighlight}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    reading: { ...s.reading, lineHighlight: v },
                  }))
                }
                label="Hover Line / Row Highlight"
                description="Gently highlights the paragraph, list item, or table row under your cursor."
              />
            </SectionCard>

            <SectionCard title="Gentle Focus Timer" subtitle="A calm, draggable Pomodoro pill with no jarring alarm sounds.">
              <ToggleRow
                checked={ps.timer.enabled}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    timer: { ...s.timer, enabled: v },
                  }))
                }
                label="Show Focus Timer Pill"
                description="Drag anywhere on the screen or collapse to a minimal pill."
              />
              <SliderRow
                label="Focus Session"
                min={5}
                max={90}
                step={5}
                value={ps.timer.focusMinutes}
                displayValue={`${ps.timer.focusMinutes} min`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    timer: { ...s.timer, focusMinutes: v },
                  }))
                }
              />
              <SliderRow
                label="Break Session"
                min={1}
                max={30}
                value={ps.timer.breakMinutes}
                displayValue={`${ps.timer.breakMinutes} min`}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    timer: { ...s.timer, breakMinutes: v },
                  }))
                }
              />
              <div className="px-3 py-2 flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-medium text-[#1d2a25] mr-1">
                  Default Corner
                </span>
                {(['bottom-right', 'bottom-left', 'top-right', 'top-left'] as TimerPosition[]).map(
                  (pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        updateProfileSettings((s) => ({
                          ...s,
                          timer: { ...s.timer, position: pos },
                        }))
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold capitalize cursor-pointer ${
                        ps.timer.position === pos
                          ? 'bg-[#2f6f6a] text-white'
                          : 'bg-[#edeae0] text-[#354640]'
                      }`}
                    >
                      {pos.replace('-', ' ')}
                    </button>
                  ),
                )}
              </div>
              <ToggleRow
                checked={ps.timer.gentlePulse}
                onChange={(v) =>
                  updateProfileSettings((s) => ({
                    ...s,
                    timer: { ...s.timer, gentlePulse: v },
                  }))
                }
                label="Gentle Visual Glow on Finish"
                description="Soft breathing outline glow instead of intrusive popups or sound."
              />
            </SectionCard>
          </div>
        )}

        {/* SITES & CUSTOM ELEMENTS TAB */}
        {activeTab === 'sites' && (
          <SiteRulesTab
            state={state}
            onUpdateSite={handleUpdateSite}
            onDeleteSite={handleDeleteSite}
            onToast={(m) => notify(m)}
          />
        )}

        {/* EXPORT / IMPORT & PRIVACY TAB */}
        {activeTab === 'backup' && (
          <div className="space-y-4">
            <SectionCard
              title="Export Settings (JSON)"
              subtitle="Back up everything to your device or share a profile with friends, classmates, or teammates for free."
            >
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const date = new Date().toISOString().slice(0, 10);
                    downloadJson(
                      `neurodivergent-full-backup-${date}.json`,
                      buildFullExport(state),
                    );
                    notify('Downloaded full JSON backup');
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2f6f6a] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#255954] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Full Backup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadJson(
                      `neurodivergent-profile-${editingProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                      buildProfileExport(editingProfile),
                    );
                    notify(`Exported profile “${editingProfile.name}”`);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#cfccc0] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#1f302a] hover:bg-[#f0ede4] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export “{editingProfile.name}”
                </button>
              </div>
            </SectionCard>

            <SectionCard
              title="Import Settings (JSON)"
              subtitle="Load a full backup, a shared profile, or a single website's custom rules. Validated 100% locally."
            >
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
                  <span className="font-semibold text-[#3f514a]">For full backups:</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    Merge with existing
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    Replace everything
                  </label>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#2f6f6a] bg-[#e9f2ef] px-4 py-2.5 text-[13px] font-semibold text-[#1f4f4a] hover:bg-[#dcebe6] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Choose JSON File to Import
                </button>
              </div>
            </SectionCard>

            <SectionCard title="Keyboard Shortcuts" subtitle="You can customize these anytime in your browser's Extensions Shortcuts page.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
                {[
                  ['Alt + Shift + N', 'Pause / resume on current site'],
                  ['Alt + Shift + E', 'Open Point-and-Click Element Customizer'],
                  ['Alt + Shift + R', 'Toggle Reading Ruler on current site'],
                  ['Alt + ↑ / ↓', 'Move Reading Ruler smoothly'],
                ].map(([keys, desc]) => (
                  <div
                    key={keys}
                    className="flex items-center gap-2.5 rounded-xl border border-[#dfdcd0] bg-white px-3 py-2"
                  >
                    <Keyboard className="w-4 h-4 text-[#2f6f6a] shrink-0" />
                    <div>
                      <div className="font-mono text-[11.5px] font-semibold text-[#1d2a25]">
                        {keys}
                      </div>
                      <div className="text-[11px] text-[#5e6e67]">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Reset & Privacy" subtitle="Zero network requests, zero accounts, zero telemetry.">
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[12.5px] text-[#52635c] max-w-md leading-relaxed">
                  All settings live exclusively inside your browser’s local extension storage.
                  Stored sites: <strong>{Object.keys(state.siteRules).length}</strong> · Profiles:{' '}
                  <strong>{state.profiles.length}</strong>.
                </p>
                <button
                  type="button"
                  onClick={handleFactoryReset}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e3c3c1] bg-[#f9eceb] px-3.5 py-2 text-[12.5px] font-semibold text-[#9a322e] hover:bg-[#f2dada] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All Settings
                </button>
              </div>
            </SectionCard>
          </div>
        )}
      </main>

      {/* Persistent Live Preview Side Panel */}
      {showPreview && (
        <aside className="xl:w-[410px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#dcd8cb] bg-[#efece2]/70 p-5">
          <div className="xl:sticky xl:top-5">
            <StudioPreview profile={editingProfile} />
          </div>
        </aside>
      )}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 rounded-xl px-4 py-2.5 text-[13px] font-semibold shadow-lg border ${
            toast.kind === 'err'
              ? 'bg-[#faeae9] text-[#8d2825] border-[#e4bab7]'
              : 'bg-[#1a332e] text-[#f5f8f6] border-[#2f6f6a]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
