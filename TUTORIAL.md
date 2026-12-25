# NeuroDivergent — Beginner Setup & User Tutorial

Welcome! This step-by-step guide walks you through **downloading, installing, and using NeuroDivergent** on any website or web dashboard — no coding required.

> **100% Free & Private:** Everything runs locally inside your browser. There are no accounts, no sign-ups, and no data leaves your device.

---

## Part 1: Download the Extension (Free)

1. Go to the project's **Releases** page on GitHub (look for **Releases** on the right side of the repository).
2. Under the latest release (for example, `v1.0.0`), download the `.zip` file for your browser:
   - **Chrome, Brave, Arc, Vivaldi, Opera, Chromium:** `neurodivergent-extension-1.0.0-chrome.zip`
   - **Microsoft Edge:** `neurodivergent-extension-1.0.0-edge.zip`
   - **Firefox, Zen Browser, LibreWolf, Waterfox, Floorp:** `neurodivergent-extension-1.0.0-firefox.zip`

---

## Part 2: Install in Your Browser

### Option A — Google Chrome, Brave, Vivaldi, Opera, or Arc
1. **Unzip (extract)** `neurodivergent-extension-1.0.0-chrome.zip` into a permanent folder (for example, `Documents/NeuroDivergent`). *Do not delete this folder later — the browser loads the extension from it.*
2. Open a new tab and go to your browser's Extensions page:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
   - Vivaldi: `vivaldi://extensions`
   - Opera: `opera://extensions`
   - Arc: `arc://extensions`
3. Turn ON **Developer mode** (toggle switch in the top-right corner).
4. Click **Load unpacked** (top-left).
5. Select the extracted folder (the one that contains `manifest.json`).
6. Click the **puzzle piece icon** in your browser toolbar and click the **pin icon** next to **NeuroDivergent** so it is always one click away.

### Option B — Microsoft Edge
1. **Unzip (extract)** `neurodivergent-extension-1.0.0-edge.zip` into a permanent folder.
2. Open a new tab and go to `edge://extensions`.
3. Turn ON **Developer mode** (left sidebar).
4. Click **Load unpacked** and select the extracted folder (containing `manifest.json`).
5. Click the **Extensions** button in the toolbar and pin **NeuroDivergent**.

### Option C — Mozilla Firefox (and Zen Browser, LibreWolf, Waterfox, Floorp)
1. You do **not** need to unzip the file for Firefox-based browsers.
2. Open a new tab and go to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…**.
4. Select `neurodivergent-extension-1.0.0-firefox.zip`.
5. Note: Temporary add-ons stay active until you close the browser. Once published on **Firefox Add-ons (AMO)**, you can install it permanently with one click.

> **What about Safari?** Safari does not load Chrome/Firefox `.zip` extensions directly — it requires converting the extension via Xcode on macOS.

> **Important tip:** After installing, **refresh any tabs that were already open** so NeuroDivergent can run on them.

---

## Part 3: Your First 2 Minutes

1. Open any website or busy dashboard (GitHub, Jira, Notion, Gmail, Canvas, Google Docs, news sites, etc.).
2. Click the **NeuroDivergent** icon in your toolbar.
3. Choose whether changes apply to:
   - **This site** — only the website you are currently viewing
   - **All sites** — your default across every website
4. Try a **one-click Profile**:
   - **Default (Off)** — leaves pages untouched until you enable features
   - **ADHD Focus** — dims sidebars, quiets badges, adds bionic reading, reading ruler, and a gentle focus timer
   - **Autism Low-Stim** — soft Sage Calm colors, reduced saturation, warm tint, zero animations, quiet badges
   - **Dyslexia Friendly** — Soft Paper background, wider letter/word spacing, comfortable line width, and reading ruler
   - **Calm Dashboard** — tailored for dense work apps (flattens harsh shadows, softens noise, hides cookie/chat popups)
   - **High Contrast** — deep low-glare dark canvas with bright readable text and yellow focus accents
5. Need a break from customization on a single page? Click **Pause** (or press `Alt + Shift + N`). Use the top-right **On/Off** button to pause everywhere.

---

## Part 4: Customize Any Element on Any Dashboard

Want to hide a distracting sidebar, dim a noisy widget, make text bigger, or reorder dashboard cards?

1. Open the website or dashboard you want to customize.
2. Press **`Alt + Shift + E`** (or open the popup and click **Pick & Customize Element on Page**, or right-click → **Customize element on this page**).
3. Move your mouse over the page — elements highlight in calm teal with a label.
4. **Click** the element you want to change. A floating toolbar appears at the bottom with live preview:
   - **Action:** `Keep`, `Hide`, `Dim` (fades until hovered), `Collapse` (shrinks until hovered), or `Focus` (highlights it).
   - **Text:** Make it smaller (`A−`) or larger (`A+`), or pick custom **Text** and **Background** colors.
   - **Reorder:** Shift items earlier/later inside flex/grid dashboards (`← Order` / `Order →`).
   - **Nudge:** Gently shift position left/right/up/down.
   - **↑ Parent:** Select the outer container/card if you clicked something too small inside it.
5. Click **Save Rule** (or **Save & Pick Another** to keep customizing). Press **`Esc`** anytime to exit.

All element rules are **saved automatically for that website only** and come back every time you revisit it.

---

## Part 5: Using the Reading & Focus Aids

- **Bionic Reading:** Bolds the start of each word to guide your eyes smoothly across lines. It safely skips code blocks, text inputs, buttons, and editors.
- **Reading Ruler (`Alt + Shift + R`):** Dims everything above and below your active reading line. Move it with your mouse or **`Alt + ↑` / `Alt + ↓`**.
- **Hover Line Highlight:** Softly highlights whichever paragraph, list item, or table row your cursor is over.
- **Gentle Focus Timer:** A small floating Pomodoro pill you can **drag anywhere** on screen or collapse (`−`). When a session ends, it pulses gently with a soft glow instead of playing a jarring alarm.

---

## Part 6: Deep Customization in NeuroDivergent Studio

Click **Open Full Studio** at the bottom of the popup to open the full customization tab:

- **Profiles:** Create your own custom profiles, duplicate built-in ones, rename them, and customize their symbols.
- **Sensory & Type:** Preview your changes live while adjusting palettes, custom colors, saturation, brightness, contrast, warm blue-light tint, reduced motion, font family, font scale, line height, letter/word spacing, and paragraph width.
- **Clutter & Layout:** Toggle card flattening, muted badges, cookie/chat overlay hiding, dimmed sidebars, spotlight `<main>`, image opacity, and optional custom CSS.
- **Reading & Timer:** Fine-tune bionic reading strength/opacity, reading ruler height/color/opacity, and focus/break timer durations & corner placement.
- **Sites & Elements:** View, edit, pause, temporarily disable, or delete every per-site rule and custom element selector you've saved.

---

## Part 7: Back Up or Share Settings (JSON Export / Import)

Because NeuroDivergent has no cloud account, **JSON Export** is how you save backups or share your setup with friends, classmates, or teammates:

- **Export everything:** Popup → **Export**, or Studio → **Export / Import** → **Export Full Backup**.
- **Export one profile:** Studio → **Profiles** → click **Export** on any profile card.
- **Export one site's layout:** Studio → **Sites & Elements** → click **Export** on that site.
- **Import:** Studio → **Export / Import** → choose **Merge with existing** (keeps your current items and adds new ones) or **Replace everything**, then click **Choose JSON File to Import**.

---

## Keyboard Shortcuts

| Shortcut | What it does |
| --- | --- |
| `Alt + Shift + N` | Pause / resume NeuroDivergent on the current site |
| `Alt + Shift + E` | Open / close the Point-and-Click Element Customizer |
| `Alt + Shift + R` | Toggle the Reading Ruler on the current site |
| `Alt + ↑` / `Alt + ↓` | Move the Reading Ruler up or down |

You can change these shortcuts anytime at `chrome://extensions/shortcuts` (Edge: `edge://extensions/shortcuts`, Firefox: `about:addons` → gear icon → **Manage Extension Shortcuts**).

---

## Troubleshooting

- **"Reload this tab first to activate the picker."** — Tabs that were already open when you installed the extension need one quick refresh (`F5` / `Ctrl+R`).
- **A browser page won't adapt (like `chrome://settings` or the extension store).** — Browsers block extensions on internal system pages for security; it works on regular `http://`, `https://`, and local `file://` pages.
- **A website looks weird after turning on a palette.** — Click **NeuroDivergent** → **This site** → set **Calm Palette** to **Off** (or click **Pause**). You can also customize that site's colors in **Open Full Studio**.
- **I hid something by mistake!** — Open the popup → **Open Full Studio** → **Sites & Elements** → find the site → click the eye icon to toggle it back on or the trash icon to delete the rule.
- **Want to update to a newer version?** — Download the newest `.zip` from GitHub Releases, extract it over your existing folder (or load the new folder), and click the **refresh** icon on NeuroDivergent in `chrome://extensions`. Export a JSON backup first if you want extra peace of mind!

---

## Need Help or Want to Contribute?

NeuroDivergent is free and open-source under the MIT License. If you find a bug on a specific dashboard or want to share a helpful feature idea, open an issue in the GitHub repository!
