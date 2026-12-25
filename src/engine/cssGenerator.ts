import { FONT_OPTIONS, PALETTE_PRESETS } from '../shared/defaults';
import type { ElementRule, PaletteColors, ProfileSettings, ResolvedSiteState } from '../shared/types';

export const STYLE_ELEMENT_ID = 'nd-injected-styles';

function getActivePalette(settings: ProfileSettings): {
  colors: PaletteColors;
  isDark: boolean;
} | null {
  const { palette, customColors } = settings.sensory;
  if (palette === 'none') return null;
  if (palette === 'custom') {
    const hex = customColors.background.replace('#', '');
    const r = parseInt(hex.slice(0, 2) || 'ff', 16);
    const g = parseInt(hex.slice(2, 4) || 'ff', 16);
    const b = parseInt(hex.slice(4, 6) || 'ff', 16);
    const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return { colors: customColors, isDark: luma < 0.45 };
  }
  const preset = PALETTE_PRESETS[palette];
  return preset ? { colors: preset.colors, isDark: preset.isDark } : null;
}

function buildElementRuleCss(rule: ElementRule): string {
  const decls: string[] = [];

  if (rule.action === 'hide') {
    decls.push('display: none !important;');
  } else if (rule.action === 'dim') {
    decls.push('opacity: 0.22 !important; transition: opacity 180ms ease !important;');
  } else if (rule.action === 'collapse') {
    decls.push(
      'max-height: 28px !important; overflow: hidden !important; opacity: 0.45 !important; transition: max-height 200ms ease, opacity 200ms ease !important;',
    );
  } else if (rule.action === 'focus') {
    decls.push(
      'outline: 2px solid #2f6f6a !important; outline-offset: 3px !important; position: relative !important; z-index: 2 !important; box-shadow: 0 8px 30px rgba(0,0,0,0.14) !important;',
    );
  }

  if (rule.fontScale && rule.fontScale !== 100) {
    decls.push(`font-size: ${rule.fontScale}% !important;`);
  }
  if (rule.textColor) {
    decls.push(`color: ${rule.textColor} !important;`);
  }
  if (rule.backgroundColor) {
    decls.push(`background-color: ${rule.backgroundColor} !important;`);
  }
  if (typeof rule.padding === 'number' && rule.padding >= 0) {
    decls.push(`padding: ${rule.padding}px !important;`);
  }
  if (typeof rule.borderRadius === 'number' && rule.borderRadius >= 0) {
    decls.push(`border-radius: ${rule.borderRadius}px !important;`);
  }
  if (typeof rule.order === 'number' && rule.order !== 0) {
    decls.push(`order: ${rule.order} !important;`);
  }
  const nx = rule.nudgeX || 0;
  const ny = rule.nudgeY || 0;
  if (nx !== 0 || ny !== 0) {
    decls.push(`transform: translate(${nx}px, ${ny}px) !important;`);
  }

  if (decls.length === 0) return '';

  let css = `${rule.selector} { ${decls.join(' ')} }`;
  if (rule.action === 'dim') {
    css += `\n${rule.selector}:hover { opacity: 1 !important; }`;
  }
  if (rule.action === 'collapse') {
    css += `\n${rule.selector}:hover { max-height: 2000px !important; opacity: 1 !important; }`;
  }
  return css;
}

export function generatePageCss(resolved: ResolvedSiteState): string {
  if (!resolved.isActive) return '';
  const { settings, elementRules } = resolved;
  const { sensory, clutter, reading } = settings;
  const chunks: string[] = [];

  // 1. Color Palette
  const paletteInfo = getActivePalette(settings);
  if (paletteInfo) {
    const { colors, isDark } = paletteInfo;
    chunks.push(`
:root {
  color-scheme: ${isDark ? 'dark' : 'light'} !important;
  --nd-bg: ${colors.background};
  --nd-surface: ${colors.surface};
  --nd-text: ${colors.text};
  --nd-muted: ${colors.mutedText};
  --nd-accent: ${colors.accent};
  --nd-border: ${colors.border};
}

html, body {
  background-color: var(--nd-bg) !important;
  background-image: none !important;
  color: var(--nd-text) !important;
}

:is(main, article, section, aside, nav, header, footer, table, thead, tbody, tr, td, th, dialog, [role="dialog"], [role="main"], [role="navigation"], [role="complementary"], [class*="card"], [class*="panel"], [class*="sidebar"], [class*="modal"], [class*="popover"], [class*="drawer"], [class*="widget"], [class*="tile"], [class*="sheet"]) {
  background-color: var(--nd-surface) !important;
  color: var(--nd-text) !important;
  border-color: var(--nd-border) !important;
}

:is(main, article) {
  background-color: var(--nd-bg) !important;
}

:is(p, li, span, div, h1, h2, h3, h4, h5, h6, label, dt, dd, blockquote, figcaption, caption) {
  color: inherit;
}

:is(h1, h2, h3, h4, h5, h6, p, li, label, dt, dd, td, th) {
  color: var(--nd-text) !important;
}

:is(small, time, [class*="muted"], [class*="subtle"], [class*="secondary"], [class*="meta"], [class*="caption"]) {
  color: var(--nd-muted) !important;
}

a, a:visited {
  color: var(--nd-accent) !important;
  text-decoration-color: color-mix(in srgb, var(--nd-accent) 55%, transparent) !important;
}

:is(input, textarea, select, button, [role="button"]) {
  background-color: var(--nd-surface) !important;
  color: var(--nd-text) !important;
  border-color: var(--nd-border) !important;
}

::selection {
  background-color: var(--nd-accent) !important;
  color: ${isDark ? '#0b0e11' : '#ffffff'} !important;
}

hr, [role="separator"] {
  border-color: var(--nd-border) !important;
  background-color: var(--nd-border) !important;
}
`);
  }

  // 2. Reduced Motion
  if (sensory.reducedMotion) {
    chunks.push(`
html {
  scroll-behavior: auto !important;
}
*, *::before, *::after {
  animation-duration: 0.001ms !important;
  animation-iteration-count: 1 !important;
  animation-delay: 0ms !important;
  transition-duration: 0.001ms !important;
  transition-delay: 0ms !important;
}
`);
  }

  // 3. Typography & Spacing
  const fontInfo = FONT_OPTIONS[sensory.fontFamily];
  if (fontInfo && fontInfo.stack) {
    chunks.push(`
body,
body :is(p, li, a, span, div, h1, h2, h3, h4, h5, h6, label, td, th, button, input, textarea, select, blockquote):not(code):not(pre):not(kbd):not(samp):not(.fa):not(.fas):not(.far):not(.fab):not(.material-icons):not(.material-symbols-outlined):not(.codicon):not([class*="icon"]):not([data-icon]) {
  font-family: ${fontInfo.stack} !important;
}
`);
  }

  if (sensory.fontScale !== 100) {
    chunks.push(`
html {
  font-size: ${sensory.fontScale}% !important;
}
`);
  }

  const textSpacingDecls: string[] = [];
  if (sensory.lineHeight > 0) {
    textSpacingDecls.push(`line-height: ${sensory.lineHeight} !important;`);
  }
  if (sensory.letterSpacing > 0) {
    textSpacingDecls.push(`letter-spacing: ${sensory.letterSpacing}em !important;`);
  }
  if (sensory.wordSpacing > 0) {
    textSpacingDecls.push(`word-spacing: ${sensory.wordSpacing}em !important;`);
  }
  if (textSpacingDecls.length > 0) {
    chunks.push(`
body :is(p, li, dd, blockquote, td, th, h1, h2, h3, h4, h5, h6, label) {
  ${textSpacingDecls.join(' ')}
}
`);
  }

  if (sensory.paragraphMaxWidth > 0) {
    chunks.push(`
:is(main, article) :is(p, blockquote, li) {
  max-width: ${sensory.paragraphMaxWidth}ch !important;
}
`);
  }

  // 4. Clutter & Dashboard Simplifier
  if (clutter.flattenCards) {
    chunks.push(`
:is(div, section, article, aside, header, nav, main, button, a, table, [class*="card"], [class*="panel"], [class*="widget"], [class*="tile"]) {
  box-shadow: none !important;
  text-shadow: none !important;
}
:is([class*="card"], [class*="panel"], [class*="widget"], [class*="tile"]) {
  border-style: solid !important;
  border-width: 1px !important;
}
`);
  }

  if (clutter.muteBadges) {
    chunks.push(`
:is([class*="badge"], [class*="Badge"], [class*="notif"], [class*="unread"], [class*="indicator-dot"], [class*="pulse"], [class*="ping"], [data-testid*="badge"], [aria-label*="notification" i]) {
  filter: grayscale(85%) !important;
  opacity: 0.42 !important;
  animation: none !important;
}
`);
  }

  if (clutter.hideStickyBanners) {
    chunks.push(`
:is([id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [id*="newsletter" i], [class*="newsletter" i], [class*="promo-banner" i], [class*="announcement-bar" i], [class*="intercom" i], [id*="intercom" i], [class*="drift-widget" i], [id*="hubspot-messages" i], [class*="zendesk" i], [class*="chat-widget" i]) {
  display: none !important;
}
`);
  }

  if (clutter.dimSidebars) {
    chunks.push(`
:is(aside, [role="complementary"], [class*="sidebar" i], [class*="side-nav" i], [class*="sidenav" i], [class*="rail" i]) {
  opacity: 0.28 !important;
  transition: opacity 180ms ease !important;
}
:is(aside, [role="complementary"], [class*="sidebar" i], [class*="side-nav" i], [class*="sidenav" i], [class*="rail" i]):hover,
:is(aside, [role="complementary"], [class*="sidebar" i], [class*="side-nav" i], [class*="sidenav" i], [class*="rail" i]):focus-within {
  opacity: 1 !important;
}
`);
  }

  if (clutter.focusMainContent) {
    chunks.push(`
body:has(main) > :is(header, footer, nav, aside),
body:has([role="main"]) > :is(header, footer, nav, aside) {
  opacity: 0.34 !important;
  transition: opacity 180ms ease !important;
}
body:has(main) > :is(header, footer, nav, aside):hover,
body:has(main) > :is(header, footer, nav, aside):focus-within,
body:has([role="main"]) > :is(header, footer, nav, aside):hover,
body:has([role="main"]) > :is(header, footer, nav, aside):focus-within {
  opacity: 1 !important;
}
`);
  }

  if (clutter.imageOpacity < 100) {
    const op = Math.max(0.2, Math.min(1, clutter.imageOpacity / 100)).toFixed(2);
    chunks.push(`
img, video, picture {
  opacity: ${op} !important;
  transition: opacity 180ms ease !important;
}
img:hover, video:hover {
  opacity: 1 !important;
}
`);
  }

  // 5. Reading aids CSS
  if (reading.lineHighlight) {
    const tint = paletteInfo?.isDark
      ? 'rgba(110, 196, 180, 0.14)'
      : 'rgba(47, 111, 106, 0.10)';
    chunks.push(`
body :is(p, li, blockquote, tr, [role="listitem"]):hover {
  background-color: ${tint} !important;
  border-radius: 4px !important;
}
`);
  }

  if (reading.bionicReading) {
    const restOpacity = Math.max(0.55, Math.min(1, reading.bionicRestOpacity / 100)).toFixed(2);
    chunks.push(`
b.nd-b {
  font-weight: 700 !important;
  opacity: 1 !important;
  color: inherit !important;
}
span.nd-r {
  opacity: ${restOpacity} !important;
  color: inherit !important;
}
`);
  }

  // 6. Per-site custom Element Rules
  for (const rule of elementRules) {
    const ruleCss = buildElementRuleCss(rule);
    if (ruleCss) chunks.push(ruleCss);
  }

  // 7. User Custom CSS
  if (clutter.customCss.trim()) {
    chunks.push(`/* Custom CSS */\n${clutter.customCss}`);
  }

  return chunks.join('\n').trim();
}
