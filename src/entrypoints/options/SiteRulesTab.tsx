import { Download, Eye, EyeOff, Globe, Pause, Play, Trash2 } from 'lucide-react';
import { SectionCard } from '../../components/Controls';
import { buildSiteRuleExport, downloadJson } from '../../shared/storage';
import type { AppState, ElementAction, SiteRule } from '../../shared/types';

interface SiteRulesTabProps {
  state: AppState;
  onUpdateSite: (hostname: string, updater: (rule: SiteRule) => SiteRule) => Promise<void>;
  onDeleteSite: (hostname: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const ACTION_OPTIONS: ElementAction[] = ['none', 'hide', 'dim', 'collapse', 'focus'];

export function SiteRulesTab({
  state,
  onUpdateSite,
  onDeleteSite,
  onToast,
}: SiteRulesTabProps) {
  const sites = Object.values(state.siteRules).sort((a, b) => b.updatedAt - a.updatedAt);

  if (sites.length === 0) {
    return (
      <SectionCard
        title="No per-site overrides yet"
        subtitle="Visit any dashboard (Jira, GitHub, Notion, LMS, Gmail, etc.) and use the popup or Element Customizer (Alt+Shift+E) to tailor that specific site."
      >
        <div className="rounded-xl border border-dashed border-[#cfd0c4] bg-[#f7f4ec] p-6 text-center text-[13px] text-[#5e6e67]">
          <Globe className="w-7 h-7 mx-auto mb-2 text-[#7a8f87]" />
          Every site customization stays 100% local in your browser and can be exported as JSON to share with others.
        </div>
      </SectionCard>
    );
  }

  return (
    <div className="space-y-4">
      {sites.map((site) => (
        <SectionCard
          key={site.hostname}
          title={site.hostname}
          subtitle={`${site.elementRules.length} custom element rule${site.elementRules.length === 1 ? '' : 's'} · ${site.paused ? 'Paused' : 'Active'}`}
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateSite(site.hostname, (r) => ({ ...r, paused: !r.paused }))
                }
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold cursor-pointer ${
                  site.paused
                    ? 'bg-[#efe1cd] text-[#844d1d]'
                    : 'bg-[#e7efeb] text-[#265a55]'
                }`}
              >
                {site.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {site.paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadJson(
                    `neurodivergent-site-${site.hostname}.json`,
                    buildSiteRuleExport(site),
                  );
                  onToast(`Exported rules for ${site.hostname}`);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d2cec1] bg-[#f7f4ec] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#23322c] hover:bg-[#ebe7dc] cursor-pointer"
                title="Export this site's rules JSON"
              >
                <Download className="w-3 h-3" />
                Export
              </button>
              <button
                type="button"
                onClick={() => onDeleteSite(site.hostname)}
                className="inline-flex items-center justify-center rounded-lg border border-[#e3c3c1] bg-[#f9eceb] p-1.5 text-[#9a322e] hover:bg-[#f2dada] cursor-pointer"
                title="Delete all overrides for this site"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            {/* Profile override for this site */}
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="font-semibold text-[#4c5e57]">Assigned profile:</span>
              <select
                value={site.profileId || ''}
                onChange={(e) =>
                  onUpdateSite(site.hostname, (r) => ({
                    ...r,
                    profileId: e.target.value || undefined,
                  }))
                }
                className="rounded-lg border border-[#cfccc0] bg-white px-2.5 py-1.5 text-[12px] text-[#1c2924]"
              >
                <option value="">Use global active profile</option>
                {state.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.emoji} {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Site-specific custom CSS */}
            <div>
              <label className="block text-[12px] font-semibold text-[#4c5e57] mb-1">
                Site-specific Custom CSS
              </label>
              <textarea
                rows={3}
                value={site.customCss || ''}
                onChange={(e) =>
                  onUpdateSite(site.hostname, (r) => ({
                    ...r,
                    customCss: e.target.value,
                  }))
                }
                placeholder={`/* Extra CSS for ${site.hostname} only */\n.noisy-banner { display: none !important; }`}
                className="w-full rounded-xl border border-[#d2cec1] bg-white p-2.5 font-mono text-[12px] text-[#1c2924] focus:outline-2 focus:outline-[#2f6f6a]"
              />
            </div>

            {/* Element Rules list */}
            {site.elementRules.length > 0 && (
              <div className="space-y-2">
                <div className="text-[12px] font-semibold text-[#4c5e57]">
                  Custom Element Rules
                </div>
                {site.elementRules.map((er) => (
                  <div
                    key={er.id}
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                      er.enabled
                        ? 'border-[#d5d2c5] bg-white'
                        : 'border-[#e4e1d7] bg-[#f4f1e9] opacity-65'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold text-[#1d2a25] truncate">
                        {er.label}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#5e6e67] truncate">
                        {er.selector}
                      </div>
                      {(er.fontScale && er.fontScale !== 100) ||
                      (er.order && er.order !== 0) ||
                      er.nudgeX ||
                      er.nudgeY ? (
                        <div className="flex flex-wrap gap-2 mt-1 text-[10.5px] text-[#2f6f6a] font-medium">
                          {er.fontScale && er.fontScale !== 100 && (
                            <span>Font {er.fontScale}%</span>
                          )}
                          {er.order && er.order !== 0 && <span>Order {er.order}</span>}
                          {(er.nudgeX || er.nudgeY) ? (
                            <span>
                              Nudge ({er.nudgeX || 0}px, {er.nudgeY || 0}px)
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={er.action}
                        onChange={(e) =>
                          onUpdateSite(site.hostname, (r) => ({
                            ...r,
                            elementRules: r.elementRules.map((x) =>
                              x.id === er.id
                                ? { ...x, action: e.target.value as ElementAction }
                                : x,
                            ),
                          }))
                        }
                        className="rounded-lg border border-[#cfccc0] bg-[#f8f6f0] px-2 py-1 text-[11.5px] capitalize"
                      >
                        {ACTION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSite(site.hostname, (r) => ({
                            ...r,
                            elementRules: r.elementRules.map((x) =>
                              x.id === er.id ? { ...x, enabled: !x.enabled } : x,
                            ),
                          }))
                        }
                        title={er.enabled ? 'Disable rule' : 'Enable rule'}
                        className="p-1.5 rounded-lg border border-[#d2cec1] bg-[#f8f6f0] text-[#354640] hover:bg-[#ebe7dc] cursor-pointer"
                      >
                        {er.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSite(site.hostname, (r) => ({
                            ...r,
                            elementRules: r.elementRules.filter((x) => x.id !== er.id),
                          }))
                        }
                        title="Delete element rule"
                        className="p-1.5 rounded-lg border border-[#e3c3c1] bg-[#f9eceb] text-[#9a322e] hover:bg-[#f2dada] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>
      ))}
    </div>
  );
}
