import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  publicDir: '../public',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss() as any],
  }),
  manifest: {
    name: 'NeuroDivergent — Calm & Custom Web UI',
    short_name: 'NeuroDivergent',
    description:
      'Adapt any website or dashboard client-side for calm focus, sensory comfort, dyslexia-friendly reading, and custom layouts. 100% free, local, and private.',
    version: '1.0.0',
    permissions: ['storage', 'activeTab', 'contextMenus'],
    host_permissions: ['<all_urls>'],
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: 'NeuroDivergent — Adapt this page',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
        48: 'icons/icon-48.png',
      },
    },
    commands: {
      'toggle-enabled': {
        suggested_key: {
          default: 'Alt+Shift+N',
        },
        description: 'Pause or resume NeuroDivergent on the current site',
      },
      'toggle-inspector': {
        suggested_key: {
          default: 'Alt+Shift+E',
        },
        description: 'Start or stop the point-and-click element customizer',
      },
      'toggle-ruler': {
        suggested_key: {
          default: 'Alt+Shift+R',
        },
        description: 'Toggle the reading ruler on the current site',
      },
    },
    browser_specific_settings: {
      gecko: {
        id: 'neurodivergent@opensource.local',
        strict_min_version: '109.0',
      },
    },
    web_accessible_resources: [
      {
        resources: ['icons/*'],
        matches: ['<all_urls>'],
      },
    ],
  },
});
