# NeuroDivergent — Calm & Custom Web UI

**NeuroDivergent** is a free, open-source, **100% local & privacy-first** cross-browser extension (Chrome, Edge, Brave, and Firefox) that adapts **any website or web dashboard** purely on the user's end — no backend, no accounts, no tracking, and zero server costs.

Whether you use Jira, GitHub, Notion, Gmail, Canvas, analytics dashboards, or news sites, NeuroDivergent lets you shape the UI for comfort, focus, and accessibility in seconds.

> **New here?** Start with the step-by-step **[User & Setup Tutorial (TUTORIAL.md)](./TUTORIAL.md)** to download, install, and customize any website in 2 minutes.

---

## Features

- **Sensory & Visual Comfort**
  - Low-glare palettes: **Soft Paper**, **Warm Sand**, **Sage Calm**, **Slate Dark**, **High Contrast**, or **Custom Colors**
  - Live **Saturation**, **Brightness**, **Contrast**, and **Warm Blue-Light Tint** controls (applied via `backdrop-filter` / multiply overlays so modals and sticky menus stay unbroken)
  - **Reduced Motion** (pauses CSS animations, transitions, pulsing indicators, and smooth-scroll jumps)
  - Readable typography & spacing: font family switcher (Clean Sans, Verdana, Lexend, Atkinson Hyperlegible, OpenDyslexic, Mono), font scale, line height, letter spacing, word spacing, and max paragraph width

- **Clutter & Dashboard Simplifier**
  - Flatten harsh card shadows & borders
  - Mute red notification badges & unread counters
  - Hide common cookie banners, newsletter popups, and floating chat bubbles
  - Dim sidebars until hovered
  - Spotlight the main content area
  - Image & media opacity control + custom CSS (per-profile and per-site)

- **Reading & ADHD Aids**
  - **Bionic Reading** (reversible, SPA-safe TreeWalker that bolds word starts and safely skips code blocks, inputs, and editors)
  - **Reading Ruler** (horizontal focus band following your mouse or `Alt+↑` / `Alt+↓`)
  - **Hover Line / Row Highlight**
  - **Gentle Focus Timer** (draggable Pomodoro pill with a soft visual glow instead of loud alarms)

- **Point-and-Click Element Customizer (`Alt+Shift+E`)**
  - Click any element on any dashboard to **Hide**, **Dim**, **Collapse**, **Focus**, resize text, change colors, **reorder inside flex/grid parents**, or nudge position
  - Includes **↑ Parent** selection, live preview, persistent resilient CSS selectors, and full management inside the Studio

- **Profiles, Per-Site Overrides & JSON Export / Import**
  - 6 built-in profiles: **Default (Off)**, **ADHD Focus**, **Autism Low-Stim**, **Dyslexia Friendly**, **Calm Dashboard**, **High Contrast**
  - Create, duplicate, rename, customize, and delete your own profiles
  - **Export / Import JSON** for full backups, single shareable profiles, or single-site rules (Merge or Replace mode)

---

## Development & Building

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run icons        # Regenerate extension PNG icons
npm run typecheck    # Run TypeScript check
npm run dev          # Live-reload dev mode (Chrome)
npm run dev:firefox  # Live-reload dev mode (Firefox)
```

### Build distribution packages for free global publishing

```bash
npm run build:all    # Builds Chrome, Firefox, and Edge into .output/
npm run zip:all      # Packages ready-to-upload .zip bundles into .output/
```

---

## Installing Locally (Free for Anyone)

For full illustrated step-by-step instructions (including how to use every feature, keyboard shortcuts, and troubleshooting), see **[TUTORIAL.md](./TUTORIAL.md)**.

### Chrome / Edge / Brave
1. Download or unzip `neurodivergent-extension-*-chrome.zip`.
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder.

### Firefox
1. Download `neurodivergent-extension-*-firefox.zip`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select the `.zip` file (or install permanently once published on Firefox Add-ons!).

---

## Publishing Globally for Free

| Store | Cost | Notes |
| --- | --- | --- |
| **GitHub Releases** | **Free** | Upload the `.zip` files from `npm run zip:all` for instant global downloads |
| **Firefox Add-ons (AMO)** | **Free** | Upload the `-firefox.zip` + source code zip |
| **Microsoft Edge Add-ons** | **Free** | Upload the `-edge.zip` (works on Edge and Chrome-compatible browsers) |
| **Chrome Web Store** | **$5 one-time** | Upload the `-chrome.zip`; include `PRIVACY.md` |

---

## Keyboard Shortcuts

- `Alt + Shift + N` — Pause / resume on the current site
- `Alt + Shift + E` — Toggle Point-and-Click Element Customizer
- `Alt + Shift + R` — Toggle Reading Ruler on the current site
- `Alt + ↑` / `Alt + ↓` — Move Reading Ruler up/down

---

## License

MIT — completely free to use, modify, share, and distribute worldwide. See [LICENSE](./LICENSE).
