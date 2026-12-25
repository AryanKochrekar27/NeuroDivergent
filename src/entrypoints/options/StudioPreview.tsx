import React, { useState } from 'react';
import { Bell, Eye, EyeOff, FileText, Home, Inbox, LayoutGrid, Search, Sparkles } from 'lucide-react';
import { FONT_OPTIONS, PALETTE_PRESETS } from '../../shared/defaults';
import type { PaletteColors, Profile } from '../../shared/types';

interface StudioPreviewProps {
  profile: Profile;
}

function renderBionicText(
  text: string,
  enabled: boolean,
  strength: number,
  restOpacity: number,
): React.ReactNode {
  if (!enabled) return text;
  return text.split(/(\s+)/).map((chunk, i) => {
    if (!/[A-Za-z]{2,}/.test(chunk)) return <span key={i}>{chunk}</span>;
    const match = chunk.match(/^([^A-Za-z]*)([A-Za-z]+)(.*)$/);
    if (!match) return <span key={i}>{chunk}</span>;
    const [, lead, word, tail] = match;
    const boldLen = Math.max(1, Math.ceil((word.length * strength) / 100));
    return (
      <span key={i}>
        {lead}
        <strong className="font-bold">{word.slice(0, boldLen)}</strong>
        <span style={{ opacity: restOpacity / 100 }}>{word.slice(boldLen)}</span>
        {tail}
      </span>
    );
  });
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

export function StudioPreview({ profile }: StudioPreviewProps) {
  const [rulerY, setRulerY] = useState<number>(195);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [mediaHovered, setMediaHovered] = useState(false);

  const s = profile.settings;
  const sensory = s.sensory;
  const clutter = s.clutter;
  const reading = s.reading;
  const timer = s.timer;

  const palette: PaletteColors =
    !compareOriginal && sensory.palette !== 'none'
      ? sensory.palette === 'custom'
        ? sensory.customColors
        : PALETTE_PRESETS[sensory.palette].colors
      : {
          background: '#f8fafc',
          surface: '#ffffff',
          text: '#0f172a',
          mutedText: '#64748b',
          accent: '#2563eb',
          border: '#e2e8f0',
        };

  const dark = isDarkHex(palette.background);
  const fontStack = !compareOriginal ? FONT_OPTIONS[sensory.fontFamily].stack || 'inherit' : 'inherit';
  const scaledFontPx = !compareOriginal ? Math.max(10, Math.min(18, (12.5 * sensory.fontScale) / 100)) : 12.5;
  const lineHeight = !compareOriginal && sensory.lineHeight > 0 ? sensory.lineHeight : 1.45;
  const letterSpacing = !compareOriginal && sensory.letterSpacing > 0 ? `${sensory.letterSpacing}em` : 'normal';
  const wordSpacing = !compareOriginal && sensory.wordSpacing > 0 ? `${sensory.wordSpacing}em` : 'normal';
  const maxWidthCh = !compareOriginal && sensory.paragraphMaxWidth > 0 ? `${Math.min(sensory.paragraphMaxWidth, 42)}ch` : undefined;

  const filterCss = compareOriginal
    ? 'none'
    : `saturate(${sensory.saturation}%) brightness(${sensory.brightness}%) contrast(${sensory.contrast}%)`;

  const applyFlat = !compareOriginal && clutter.flattenCards;
  const applyMutedBadges = !compareOriginal && clutter.muteBadges;
  const applyHideBanners = !compareOriginal && clutter.hideStickyBanners;
  const applyDimSidebar = !compareOriginal && clutter.dimSidebars;
  const applyFocusMain = !compareOriginal && clutter.focusMainContent;
  const applyLineHighlight = !compareOriginal && reading.lineHighlight;
  const applyBionic = !compareOriginal && reading.bionicReading;
  const applyRuler = !compareOriginal && reading.readingRuler;
  const applyTimer = !compareOriginal && timer.enabled;
  const imgOpacity = compareOriginal || mediaHovered ? 1 : clutter.imageOpacity / 100;

  const lineHoverBg = dark ? 'rgba(110, 196, 180, 0.16)' : 'rgba(47, 111, 106, 0.10)';

  const chips: string[] = [];
  if (sensory.palette !== 'none') {
    chips.push(
      sensory.palette === 'custom'
        ? 'Custom palette'
        : PALETTE_PRESETS[sensory.palette].name,
    );
  }
  if (sensory.saturation !== 100) chips.push(`Sat ${sensory.saturation}%`);
  if (sensory.brightness !== 100) chips.push(`Bright ${sensory.brightness}%`);
  if (sensory.contrast !== 100) chips.push(`Contrast ${sensory.contrast}%`);
  if (sensory.warmTint > 0) chips.push(`Warm ${sensory.warmTint}%`);
  if (sensory.reducedMotion) chips.push('No motion');
  if (sensory.fontFamily !== 'default') chips.push(FONT_OPTIONS[sensory.fontFamily].name);
  if (sensory.fontScale !== 100) chips.push(`Font ${sensory.fontScale}%`);
  if (clutter.flattenCards) chips.push('Flat cards');
  if (clutter.muteBadges) chips.push('Quiet badges');
  if (clutter.hideStickyBanners) chips.push('No popups');
  if (clutter.dimSidebars) chips.push('Dim sidebar');
  if (clutter.focusMainContent) chips.push('Spotlight');
  if (reading.bionicReading) chips.push('Bionic');
  if (reading.readingRuler) chips.push('Ruler');
  if (reading.lineHighlight) chips.push('Line highlight');
  if (timer.enabled) chips.push(`Timer ${timer.focusMinutes}m`);

  const scaledRulerH = Math.max(22, Math.min(82, Math.round(reading.rulerHeight * 0.72)));
  const rulerAlpha = Math.max(0.08, Math.min(0.6, reading.rulerOpacity / 100));

  const timerPosClass =
    timer.position === 'top-left'
      ? 'top-9 left-2.5'
      : timer.position === 'top-right'
        ? 'top-9 right-2.5'
        : timer.position === 'bottom-left'
          ? 'bottom-2.5 left-2.5'
          : 'bottom-2.5 right-2.5';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!applyRuler) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setRulerY(Math.max(scaledRulerH / 2, Math.min(rect.height - scaledRulerH / 2, e.clientY - rect.top)));
  };

  return (
    <div className="space-y-3">
      {/* Preview Panel Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#182620]">
            <Sparkles className="w-3.5 h-3.5 text-[#2f6f6a]" />
            Live Preview
          </div>
          <p className="text-[11px] text-[#5d6e67] truncate">
            {compareOriginal
              ? 'Showing unstyled original dashboard'
              : `Previewing “${profile.name}”`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCompareOriginal((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
            compareOriginal
              ? 'border-[#b8864c] bg-[#f4e7d4] text-[#7c4d1b]'
              : 'border-[#c7d3cd] bg-[#fcfbf7] text-[#28453e] hover:bg-[#e8efec]'
          }`}
        >
          {compareOriginal ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {compareOriginal ? 'Show Adapted' : 'Before / After'}
        </button>
      </div>

      {/* Browser Mock Frame */}
      <div className="rounded-2xl border border-[#cfccc0] bg-[#e6e3d8] p-1.5 shadow-sm">
        {/* Mini Address Bar */}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d68b80]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ddb973]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#7db195]" />
          </div>
          <div className="flex-1 truncate rounded-md bg-[#f5f3ec] px-2 py-0.5 text-center text-[10px] font-mono text-[#5c6b64] border border-[#d6d2c5]">
            workspace.example.app/dashboard
          </div>
          <span
            className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full ${
              !compareOriginal && sensory.reducedMotion
                ? 'bg-[#dce7e2] text-[#28594f]'
                : 'bg-[#ede4d1] text-[#7d5a24]'
            }`}
          >
            {!compareOriginal && sensory.reducedMotion ? 'Calm' : 'Live'}
          </span>
        </div>

        {/* Simulated Website Viewport */}
        <div
          onMouseMove={handleMouseMove}
          className="relative h-[440px] overflow-hidden rounded-xl border transition-all"
          style={{
            backgroundColor: palette.background,
            borderColor: palette.border,
            color: palette.text,
            fontFamily: fontStack,
            fontSize: `${scaledFontPx}px`,
            lineHeight,
            letterSpacing,
            wordSpacing,
          }}
        >
          {/* Visual filter layer */}
          <div
            className="h-full w-full flex flex-col"
            style={{ filter: filterCss }}
          >
            {/* Mini Header */}
            <div
              className="flex items-center justify-between gap-2 px-3 py-2 border-b transition-opacity"
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.border,
                opacity: applyFocusMain ? 0.38 : 1,
                boxShadow: applyFlat ? 'none' : '0 1px 4px rgba(0,0,0,0.08)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" style={{ color: palette.accent }} />
                <span className="font-semibold text-[1em] truncate">
                  {renderBionicText('Team Board', applyBionic, reading.bionicStrength, reading.bionicRestOpacity)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="hidden sm:flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.78em]"
                  style={{
                    borderColor: palette.border,
                    color: palette.mutedText,
                    backgroundColor: palette.background,
                  }}
                >
                  <Search className="w-2.5 h-2.5" />
                  Search
                </div>
                <div className="relative">
                  <Bell className="w-3.5 h-3.5" style={{ color: palette.text }} />
                  <span
                    className={`absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center text-white ${
                      !(!compareOriginal && sensory.reducedMotion) && !applyMutedBadges
                        ? 'animate-pulse'
                        : ''
                    }`}
                    style={{
                      backgroundColor: applyMutedBadges ? '#8b9396' : '#dc2626',
                      opacity: applyMutedBadges ? 0.45 : 1,
                    }}
                  >
                    12
                  </span>
                </div>
              </div>
            </div>

            {/* Body: Sidebar + Main */}
            <div className="flex-1 flex min-h-0">
              {/* Mini Sidebar */}
              <div
                onMouseEnter={() => setSidebarHovered(true)}
                onMouseLeave={() => setSidebarHovered(false)}
                className="w-28 shrink-0 border-r p-2 space-y-1 transition-opacity"
                style={{
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity:
                    (applyDimSidebar || applyFocusMain) && !sidebarHovered
                      ? 0.3
                      : 1,
                }}
              >
                {[
                  { icon: Home, label: 'Overview', badge: '' },
                  { icon: Inbox, label: 'Inbox', badge: '5' },
                  { icon: FileText, label: 'Tasks', badge: '3' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-md px-1.5 py-1 text-[0.8em]"
                    style={{
                      backgroundColor:
                        item.label === 'Overview'
                          ? dark
                            ? 'rgba(255,255,255,0.08)'
                            : 'rgba(0,0,0,0.05)'
                          : 'transparent',
                    }}
                  >
                    <span className="flex items-center gap-1 truncate">
                      <item.icon className="w-3 h-3 shrink-0" style={{ color: palette.accent }} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className="rounded-full px-1 text-[9px] font-bold text-white"
                        style={{
                          backgroundColor: applyMutedBadges ? '#8b9396' : '#ef4444',
                          opacity: applyMutedBadges ? 0.45 : 1,
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                ))}
                <div
                  className="pt-2 px-1.5 text-[0.72em]"
                  style={{ color: palette.mutedText }}
                >
                  {applyDimSidebar ? 'Hover to reveal' : 'Shortcuts'}
                </div>
              </div>

              {/* Mini Main Area */}
              <div className="flex-1 p-3 space-y-2.5 overflow-hidden">
                {/* Main Card */}
                <div
                  className="rounded-lg border p-2.5 transition-all"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    boxShadow: applyFlat
                      ? 'none'
                      : '0 4px 14px rgba(15, 23, 42, 0.12)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-semibold text-[0.95em]">
                      {renderBionicText(
                        'Weekly Sprint Summary',
                        applyBionic,
                        reading.bionicStrength,
                        reading.bionicRestOpacity,
                      )}
                    </span>
                    <a
                      href="#preview"
                      onClick={(e) => e.preventDefault()}
                      className="text-[0.78em] font-medium underline"
                      style={{ color: palette.accent }}
                    >
                      View all
                    </a>
                  </div>
                  <p
                    className="m-0 rounded px-1 -mx-1 transition-colors text-[0.84em]"
                    onMouseEnter={() => setHoveredRow(0)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{
                      color: palette.text,
                      maxWidth: maxWidthCh,
                      backgroundColor:
                        applyLineHighlight && hoveredRow === 0 ? lineHoverBg : 'transparent',
                    }}
                  >
                    {renderBionicText(
                      'Calm, clear interfaces reduce cognitive load so you can scan any dashboard without visual overwhelm.',
                      applyBionic,
                      reading.bionicStrength,
                      reading.bionicRestOpacity,
                    )}
                  </p>
                </div>

                {/* Decorative Media Card */}
                <div
                  onMouseEnter={() => setMediaHovered(true)}
                  onMouseLeave={() => setMediaHovered(false)}
                  className="rounded-lg border p-2 flex items-center gap-2.5 transition-all"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    boxShadow: applyFlat
                      ? 'none'
                      : '0 3px 10px rgba(15, 23, 42, 0.10)',
                  }}
                >
                  <div
                    className="w-14 h-11 rounded-md shrink-0 transition-opacity"
                    style={{
                      opacity: imgOpacity,
                      background: 'linear-gradient(135deg, #2563eb 0%, #0ea5e9 45%, #10b981 100%)',
                    }}
                    title="Hover to preview at 100% opacity"
                  />
                  <div className="min-w-0 text-[0.8em]">
                    <div className="font-semibold truncate">
                      {renderBionicText(
                        'Design Review Deck',
                        applyBionic,
                        reading.bionicStrength,
                        reading.bionicRestOpacity,
                      )}
                    </div>
                    <div className="truncate" style={{ color: palette.mutedText }}>
                      {renderBionicText(
                        'Updated 10 mins ago · Media preview',
                        applyBionic,
                        reading.bionicStrength,
                        reading.bionicRestOpacity,
                      )}
                    </div>
                  </div>
                </div>

                {/* Task Rows (great for testing line highlight & spacing) */}
                <div
                  className="rounded-lg border p-2 space-y-1 transition-all"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    boxShadow: applyFlat
                      ? 'none'
                      : '0 3px 10px rgba(15, 23, 42, 0.08)',
                  }}
                >
                  {[
                    'Review accessibility contrast notes',
                    'Archive noisy sidebar widgets',
                    'Export shared team profile JSON',
                  ].map((item, idx) => (
                    <div
                      key={item}
                      onMouseEnter={() => setHoveredRow(idx + 1)}
                      onMouseLeave={() => setHoveredRow(null)}
                      className="rounded px-1.5 py-0.5 text-[0.8em] transition-colors flex items-center gap-1.5"
                      style={{
                        backgroundColor:
                          applyLineHighlight && hoveredRow === idx + 1
                            ? lineHoverBg
                            : 'transparent',
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: palette.accent }}
                      />
                      <span className="truncate">
                        {renderBionicText(
                          item,
                          applyBionic,
                          reading.bionicStrength,
                          reading.bionicRestOpacity,
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Simulated Cookie / Promo Sticky Banner */}
            {!applyHideBanners && (
              <div
                className="flex items-center justify-between gap-2 px-3 py-1.5 border-t text-[0.75em]"
                style={{
                  backgroundColor: dark ? '#2a241b' : '#fef3c7',
                  borderColor: dark ? '#5c4b30' : '#f59e0b',
                  color: dark ? '#fde68a' : '#78350f',
                }}
              >
                <span className="truncate">
                  Cookie notice &amp; promo chat banner
                </span>
                <span className="font-bold shrink-0">Accept</span>
              </div>
            )}
          </div>

          {/* Warm Blue-Light Tint Overlay */}
          {!compareOriginal && sensory.warmTint > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundColor: `rgba(255, 198, 128, ${(sensory.warmTint / 100).toFixed(2)})`,
                mixBlendMode: 'multiply',
              }}
            />
          )}

          {/* Interactive Reading Ruler Overlay */}
          {applyRuler && (
            <>
              <div
                className="absolute left-0 right-0 top-0 pointer-events-none"
                style={{
                  height: `${Math.max(0, rulerY - scaledRulerH / 2)}px`,
                  background: `rgba(14, 22, 20, ${(rulerAlpha * 0.85).toFixed(2)})`,
                }}
              />
              <div
                className="absolute left-0 right-0 pointer-events-none"
                style={{
                  top: `${Math.max(0, rulerY - scaledRulerH / 2)}px`,
                  height: `${scaledRulerH}px`,
                  borderTop: `2px solid ${reading.rulerTint}`,
                  borderBottom: `2px solid ${reading.rulerTint}`,
                  backgroundColor: `${reading.rulerTint}1a`,
                }}
              />
              <div
                className="absolute left-0 right-0 bottom-0 pointer-events-none"
                style={{
                  top: `${Math.max(0, rulerY + scaledRulerH / 2)}px`,
                  background: `rgba(14, 22, 20, ${(rulerAlpha * 0.85).toFixed(2)})`,
                }}
              />
            </>
          )}

          {/* Mini Focus Timer Pill */}
          {applyTimer && (
            <div
              className={`absolute ${timerPosClass} pointer-events-none inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border shadow-md text-[10.5px] font-semibold`}
              style={{
                backgroundColor: 'rgba(247, 245, 238, 0.96)',
                color: '#1f2b27',
                borderColor: 'rgba(47, 111, 106, 0.35)',
              }}
            >
              <span className="w-2 h-2 rounded-full bg-[#2f6f6a]" />
              <span className="tabular-nums font-bold">
                {String(timer.focusMinutes).padStart(2, '0')}:00
              </span>
              <span className="text-[9px] uppercase tracking-wide text-[#4f635c]">
                Focus
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Active Changes Summary Chips */}
      <div className="rounded-xl border border-[#dcd8cb] bg-[#fcfbf7] p-3">
        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5d6d66] mb-1.5">
          Active adjustments ({chips.length})
        </div>
        {chips.length === 0 ? (
          <div className="text-[11.5px] text-[#6a7872]">
            Default appearance — toggle any option on the left to see live changes here.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span
                key={c}
                className="rounded-full bg-[#e6efec] px-2 py-0.5 text-[10.5px] font-medium text-[#214f49]"
              >
                {c}
              </span>
            ))}
          </div>
        )}
        {applyRuler && (
          <div className="mt-2 text-[10.5px] text-[#5e6e67]">
            Tip: move your mouse over the preview to test the reading ruler.
          </div>
        )}
      </div>
    </div>
  );
}
