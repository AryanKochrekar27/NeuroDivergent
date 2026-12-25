import type {
  AppState,
  FontFamilyId,
  PaletteColors,
  PaletteId,
  Profile,
  ProfileSettings,
} from './types';

export const PALETTE_PRESETS: Record<
  Exclude<PaletteId, 'none' | 'custom'>,
  { name: string; description: string; colors: PaletteColors; isDark: boolean }
> = {
  'soft-paper': {
    name: 'Soft Paper',
    description: 'Low-glare cream page with gentle charcoal ink',
    isDark: false,
    colors: {
      background: '#f5f1e6',
      surface: '#ece6d6',
      text: '#26231d',
      mutedText: '#5e564a',
      accent: '#2f6f6a',
      border: '#d3cab5',
    },
  },
  'warm-sand': {
    name: 'Warm Sand',
    description: 'Cozy sepia-tinted canvas to reduce eye fatigue',
    isDark: false,
    colors: {
      background: '#efe3cf',
      surface: '#e4d4ba',
      text: '#2e241b',
      mutedText: '#665441',
      accent: '#8a5228',
      border: '#cab698',
    },
  },
  'sage-calm': {
    name: 'Sage Calm',
    description: 'Soothing muted green palette for sensory relief',
    isDark: false,
    colors: {
      background: '#e9f0eb',
      surface: '#dce6df',
      text: '#1f2d27',
      mutedText: '#4e635a',
      accent: '#2e6e58',
      border: '#c0d1c5',
    },
  },
  'slate-dark': {
    name: 'Slate Dark',
    description: 'Soft dark mode without harsh pure black contrast',
    isDark: true,
    colors: {
      background: '#192028',
      surface: '#222c37',
      text: '#dde5ec',
      mutedText: '#9aaab9',
      accent: '#6ec4b4',
      border: '#344252',
    },
  },
  'high-contrast': {
    name: 'High Contrast',
    description: 'Crisp high-legibility dark surfaces and bright text',
    isDark: true,
    colors: {
      background: '#0b0e11',
      surface: '#14191f',
      text: '#f7fafc',
      mutedText: '#cbd5e1',
      accent: '#facc15',
      border: '#475569',
    },
  },
};

export const FONT_OPTIONS: Record<
  FontFamilyId,
  { name: string; stack: string; hint: string }
> = {
  default: {
    name: 'Site Default',
    stack: '',
    hint: 'Keep each dashboard’s original font',
  },
  'system-sans': {
    name: 'Clean Sans',
    stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    hint: 'Familiar, crisp system UI typography',
  },
  verdana: {
    name: 'Verdana (Wide)',
    stack: 'Verdana, Geneva, Tahoma, sans-serif',
    hint: 'Generous spacing and distinct letter shapes',
  },
  lexend: {
    name: 'Lexend',
    stack: '"Lexend", "Verdana", system-ui, sans-serif',
    hint: 'Designed for smoother reading fluency (uses local install or wide fallback)',
  },
  atkinson: {
    name: 'Atkinson Hyperlegible',
    stack: '"Atkinson Hyperlegible", "Segoe UI", Verdana, sans-serif',
    hint: 'High character distinction (b/d/p/q/l/I/1)',
  },
  opendyslexic: {
    name: 'OpenDyslexic',
    stack: '"OpenDyslexic", "Comic Sans MS", "Verdana", sans-serif',
    hint: 'Weighted bottoms to reduce letter flipping',
  },
  mono: {
    name: 'Readable Mono',
    stack: '"Cascadia Mono", "Consolas", ui-monospace, monospace',
    hint: 'Fixed-width alignment for tables & dense data',
  },
};

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  sensory: {
    palette: 'none',
    customColors: {
      background: '#f2f4f3',
      surface: '#e6ebe9',
      text: '#1f2926',
      mutedText: '#51605b',
      accent: '#2f6f6a',
      border: '#c7d3ce',
    },
    saturation: 100,
    brightness: 100,
    contrast: 100,
    warmTint: 0,
    reducedMotion: false,
    fontFamily: 'default',
    fontScale: 100,
    lineHeight: 0,
    letterSpacing: 0,
    wordSpacing: 0,
    paragraphMaxWidth: 0,
  },
  clutter: {
    flattenCards: false,
    muteBadges: false,
    hideStickyBanners: false,
    dimSidebars: false,
    focusMainContent: false,
    imageOpacity: 100,
    customCss: '',
  },
  reading: {
    bionicReading: false,
    bionicStrength: 45,
    bionicRestOpacity: 78,
    readingRuler: false,
    rulerHeight: 46,
    rulerTint: '#2f6f6a',
    rulerOpacity: 20,
    lineHighlight: false,
  },
  timer: {
    enabled: false,
    focusMinutes: 25,
    breakMinutes: 5,
    gentlePulse: true,
    position: 'bottom-right',
  },
};

export function cloneSettings(settings: ProfileSettings): ProfileSettings {
  return {
    sensory: {
      ...settings.sensory,
      customColors: { ...settings.sensory.customColors },
    },
    clutter: { ...settings.clutter },
    reading: { ...settings.reading },
    timer: { ...settings.timer },
  };
}

export const BUILT_IN_PROFILES: Profile[] = [
  {
    id: 'default',
    name: 'Default (Off)',
    description: 'Clean baseline with no automatic changes until you toggle features.',
    emoji: '○',
    isBuiltIn: true,
    updatedAt: 0,
    settings: cloneSettings(DEFAULT_PROFILE_SETTINGS),
  },
  {
    id: 'adhd-focus',
    name: 'ADHD Focus',
    description: 'Dims sidebars, mutes badges, adds bionic reading, reading ruler, and a gentle focus timer.',
    emoji: '◎',
    isBuiltIn: true,
    updatedAt: 0,
    settings: {
      sensory: {
        ...DEFAULT_PROFILE_SETTINGS.sensory,
        customColors: { ...DEFAULT_PROFILE_SETTINGS.sensory.customColors },
        saturation: 84,
        warmTint: 6,
        reducedMotion: true,
        lineHeight: 1.55,
      },
      clutter: {
        ...DEFAULT_PROFILE_SETTINGS.clutter,
        flattenCards: true,
        muteBadges: true,
        dimSidebars: true,
        focusMainContent: true,
        imageOpacity: 92,
      },
      reading: {
        bionicReading: true,
        bionicStrength: 46,
        bionicRestOpacity: 76,
        readingRuler: true,
        rulerHeight: 46,
        rulerTint: '#2f6f6a',
        rulerOpacity: 22,
        lineHighlight: true,
      },
      timer: {
        enabled: true,
        focusMinutes: 25,
        breakMinutes: 5,
        gentlePulse: true,
        position: 'bottom-right',
      },
    },
  },
  {
    id: 'autism-low-stim',
    name: 'Autism Low-Stim',
    description: 'Sage Calm palette, softer colors, zero animations, quiet badges, and flattened shadows.',
    emoji: '◐',
    isBuiltIn: true,
    updatedAt: 0,
    settings: {
      sensory: {
        ...DEFAULT_PROFILE_SETTINGS.sensory,
        customColors: { ...DEFAULT_PROFILE_SETTINGS.sensory.customColors },
        palette: 'sage-calm',
        saturation: 72,
        brightness: 96,
        warmTint: 12,
        reducedMotion: true,
        lineHeight: 1.6,
      },
      clutter: {
        ...DEFAULT_PROFILE_SETTINGS.clutter,
        flattenCards: true,
        muteBadges: true,
        hideStickyBanners: true,
        imageOpacity: 85,
      },
      reading: {
        ...DEFAULT_PROFILE_SETTINGS.reading,
        lineHighlight: true,
      },
      timer: {
        ...DEFAULT_PROFILE_SETTINGS.timer,
      },
    },
  },
  {
    id: 'dyslexia-friendly',
    name: 'Dyslexia Friendly',
    description: 'Soft Paper background, spacious letter/word spacing, comfortable line width, and reading ruler.',
    emoji: '¶',
    isBuiltIn: true,
    updatedAt: 0,
    settings: {
      sensory: {
        ...DEFAULT_PROFILE_SETTINGS.sensory,
        customColors: { ...DEFAULT_PROFILE_SETTINGS.sensory.customColors },
        palette: 'soft-paper',
        reducedMotion: true,
        fontFamily: 'verdana',
        fontScale: 108,
        lineHeight: 1.75,
        letterSpacing: 0.05,
        wordSpacing: 0.14,
        paragraphMaxWidth: 68,
      },
      clutter: {
        ...DEFAULT_PROFILE_SETTINGS.clutter,
        flattenCards: true,
        muteBadges: true,
      },
      reading: {
        bionicReading: false,
        bionicStrength: 42,
        bionicRestOpacity: 80,
        readingRuler: true,
        rulerHeight: 52,
        rulerTint: '#c9a66b',
        rulerOpacity: 24,
        lineHighlight: true,
      },
      timer: {
        ...DEFAULT_PROFILE_SETTINGS.timer,
      },
    },
  },
  {
    id: 'calm-dashboard',
    name: 'Calm Dashboard',
    description: 'Built for dense SaaS apps (Jira, GitHub, Notion, admin panels) — flattens cards and quiets noise.',
    emoji: '⊞',
    isBuiltIn: true,
    updatedAt: 0,
    settings: {
      sensory: {
        ...DEFAULT_PROFILE_SETTINGS.sensory,
        customColors: { ...DEFAULT_PROFILE_SETTINGS.sensory.customColors },
        saturation: 80,
        warmTint: 6,
        reducedMotion: true,
        fontScale: 103,
      },
      clutter: {
        ...DEFAULT_PROFILE_SETTINGS.clutter,
        flattenCards: true,
        muteBadges: true,
        hideStickyBanners: true,
        dimSidebars: false,
        imageOpacity: 94,
      },
      reading: {
        ...DEFAULT_PROFILE_SETTINGS.reading,
        lineHighlight: true,
      },
      timer: {
        ...DEFAULT_PROFILE_SETTINGS.timer,
      },
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    description: 'Deep low-glare dark canvas, crisp text, yellow focus accents, larger type, and zero motion.',
    emoji: '◑',
    isBuiltIn: true,
    updatedAt: 0,
    settings: {
      sensory: {
        ...DEFAULT_PROFILE_SETTINGS.sensory,
        customColors: { ...DEFAULT_PROFILE_SETTINGS.sensory.customColors },
        palette: 'high-contrast',
        contrast: 108,
        reducedMotion: true,
        fontScale: 108,
        lineHeight: 1.55,
      },
      clutter: {
        ...DEFAULT_PROFILE_SETTINGS.clutter,
        flattenCards: true,
        muteBadges: true,
      },
      reading: {
        ...DEFAULT_PROFILE_SETTINGS.reading,
        lineHighlight: true,
      },
      timer: {
        ...DEFAULT_PROFILE_SETTINGS.timer,
      },
    },
  },
];

export function createInitialAppState(): AppState {
  return {
    schemaVersion: 1,
    enabled: true,
    activeProfileId: 'default',
    profiles: BUILT_IN_PROFILES.map((p) => ({
      ...p,
      settings: cloneSettings(p.settings),
    })),
    siteRules: {},
    globalOverrides: {},
  };
}
