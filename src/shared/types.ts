export type PaletteId =
  | 'none'
  | 'soft-paper'
  | 'warm-sand'
  | 'sage-calm'
  | 'slate-dark'
  | 'high-contrast'
  | 'custom';

export type FontFamilyId =
  | 'default'
  | 'system-sans'
  | 'verdana'
  | 'lexend'
  | 'atkinson'
  | 'opendyslexic'
  | 'mono';

export type TimerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface PaletteColors {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  accent: string;
  border: string;
}

export interface SensorySettings {
  palette: PaletteId;
  customColors: PaletteColors;
  /** 0 to 150 (100 = normal) */
  saturation: number;
  /** 60 to 130 (100 = normal) */
  brightness: number;
  /** 75 to 140 (100 = normal) */
  contrast: number;
  /** 0 to 45 warm overlay strength */
  warmTint: number;
  reducedMotion: boolean;
  fontFamily: FontFamilyId;
  /** 85 to 150 (100 = normal) */
  fontScale: number;
  /** 0 = untouched, otherwise 1.2 to 2.4 */
  lineHeight: number;
  /** 0 to 0.16 em */
  letterSpacing: number;
  /** 0 to 0.45 em */
  wordSpacing: number;
  /** 0 = untouched, otherwise 45 to 100 ch */
  paragraphMaxWidth: number;
}

export interface ClutterSettings {
  flattenCards: boolean;
  muteBadges: boolean;
  hideStickyBanners: boolean;
  dimSidebars: boolean;
  focusMainContent: boolean;
  /** 20 to 100 */
  imageOpacity: number;
  customCss: string;
}

export interface ReadingSettings {
  bionicReading: boolean;
  /** 25 to 65% of word bolded */
  bionicStrength: number;
  /** 55 to 100% opacity for remaining letters */
  bionicRestOpacity: number;
  readingRuler: boolean;
  /** 24 to 140 px */
  rulerHeight: number;
  rulerTint: string;
  /** 10 to 80% */
  rulerOpacity: number;
  lineHighlight: boolean;
}

export interface FocusTimerSettings {
  enabled: boolean;
  /** 5 to 90 */
  focusMinutes: number;
  /** 1 to 30 */
  breakMinutes: number;
  gentlePulse: boolean;
  position: TimerPosition;
}

export interface ProfileSettings {
  sensory: SensorySettings;
  clutter: ClutterSettings;
  reading: ReadingSettings;
  timer: FocusTimerSettings;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends Array<infer U>
      ? Array<U>
      : DeepPartial<T[K]>
    : T[K];
};

export interface Profile {
  id: string;
  name: string;
  description: string;
  emoji: string;
  isBuiltIn: boolean;
  updatedAt: number;
  settings: ProfileSettings;
}

export type ElementAction = 'none' | 'hide' | 'dim' | 'collapse' | 'focus';

export interface ElementRule {
  id: string;
  selector: string;
  label: string;
  action: ElementAction;
  fontScale?: number;
  textColor?: string;
  backgroundColor?: string;
  padding?: number;
  borderRadius?: number;
  order?: number;
  nudgeX?: number;
  nudgeY?: number;
  enabled: boolean;
  createdAt: number;
}

export interface SiteRule {
  hostname: string;
  paused: boolean;
  profileId?: string;
  customCss?: string;
  overrides?: DeepPartial<ProfileSettings>;
  elementRules: ElementRule[];
  updatedAt: number;
}

export interface AppState {
  schemaVersion: 1;
  enabled: boolean;
  activeProfileId: string;
  profiles: Profile[];
  siteRules: Record<string, SiteRule>;
  globalOverrides: DeepPartial<ProfileSettings>;
}

export type ExportKind = 'full' | 'profile' | 'site-rule';

export interface ExportBundle {
  format: 'neurodivergent-export';
  schemaVersion: 1;
  kind: ExportKind;
  exportedAt: string;
  payload: AppState | Profile | SiteRule;
}

export interface ResolvedSiteState {
  hostname: string;
  isActive: boolean;
  pauseReason: 'global-off' | 'site-paused' | 'restricted-url' | null;
  profile: Profile;
  settings: ProfileSettings;
  siteRule: SiteRule | null;
  elementRules: ElementRule[];
}
