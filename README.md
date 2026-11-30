<div align="center">

# TestPortal Shield

**Minimalist Manifest V3 browser extension that neutralizes anti-tamper and focus-loss detection on TestPortal and Microsoft Teams web exams.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-45B36B?style=for-the-badge&logo=googlechrome&logoColor=white)](#tech-stack)
[![React 18](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#tech-stack)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#tech-stack)
[![Vite 5](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#tech-stack)
[![CI](https://img.shields.io/github/actions/workflow/status/quwngdwat/testportal-shield/ci.yml?branch=main&style=for-the-badge&label=CI&logo=githubactions&logoColor=white)](https://github.com/quwngdwat/testportal-shield/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-45B36B?style=for-the-badge)](LICENSE)

[Overview](#overview) |
[Protection Matrix](#protection-matrix) |
[How It Works](#how-it-works) |
[Installation](#installation) |
[Usage](#usage) |
[Architecture](#architecture) |
[Build](#build-from-source) |
[Troubleshooting](#troubleshooting) |
[FAQ](#faq)

</div>

---

## Overview

TestPortal Shield is a zero-configuration, offline-first Chrome extension designed to defeat the **Honest Respondent Technology** plugin-detection system and focus-loss monitoring on TestPortal exam pages. It is built on Chrome's Manifest V3 platform with a compact dark-themed popup (`310 x 256`), a live `HH:MM:SS` session timer, and a stealth page-world injection pipeline.

### Design Principles

- **Zero External Requests** -- No telemetry, no remote fonts, no API keys, no CDN dependencies, and no accounts required. The extension operates entirely offline after installation.
- **Stealth Injection** -- Injects the page-world guard via a DOM `<script>` tag referencing a `web_accessible_resource`, identical to the proven method used by [testportal-gpt](https://github.com/danrog303/testportal-gpt). The injected `<script>` element is removed from the DOM immediately after execution, leaving no detectable trace.
- **Deferred Execution** -- The anti-tamper script is injected 3 seconds after the `window.load` event to ensure TestPortal's jQuery, Bootstrap, and Alpaca.js form libraries have fully initialized before `document.hasFocus` is overridden. This prevents the Test Start Form spinner from freezing.
- **Persistent State & Badge** -- Syncs enabled/disabled state across the popup, content scripts, and service worker via `chrome.storage.local`. When active, the toolbar icon displays a green `ON` badge.
- **Lightweight Footprint** -- Total production bundle (`dist/`) is ~184 KB uncompressed (popup JS bundle is ~49 KB gzipped).

---

## Protection Matrix

TestPortal's **Honest Respondent Technology** uses multiple JavaScript-level checks to detect tab switching, window blur, and browser plugin interference. The anti-tamper script neutralizes these checks with three targeted overrides:

| Guard | Target | Mechanism | Why It Works |
| :--- | :--- | :--- | :--- |
| **Telemetry Blocker** | `window.logToServer` | Replaced with `() => false` | Prevents TestPortal from sending tamper events (tab-switch, focus-loss) to its backend analytics |
| **Plugin Detection Bypass** | `document.hasFocus` | Property getter redefined to throw `ReferenceError("antiTestportalFeature")` | TestPortal's plugin-detection code calls `document.hasFocus()` during initialization. The thrown `ReferenceError` causes the check to fall into its own catch block, which interprets the error as "no plugin interference detected" and skips the redirect to `DspUnsupportedBrowserPlugins.html` |
| **Error Suppression** | `window` `"error"` event | Global listener returns `true` | Catches the `ReferenceError` thrown by the `hasFocus` override before the page's own error-reporting handlers (e.g., `errorlog.js`) can process or log it to the server |

> [!IMPORTANT]
> The `hasFocus` override uses a `ReferenceError` throw instead of returning `true` or `false`. This is intentional and matches the [testportal-gpt](https://github.com/danrog303/testportal-gpt) implementation. Returning a boolean value does not bypass TestPortal's plugin detection -- only the `ReferenceError` path successfully prevents the "Switch off plugins or change your browser" block page.

### Supported Domains

The extension activates on the following URL patterns (declared in `manifest.json` and validated at runtime by `isHostSupported()`):

| Platform | Matched Hosts | Use Case |
| :--- | :--- | :--- |
| **TestPortal** | `testportal.net`, `testportal.pl`, `testportal.com` and all subdomains (`*.testportal.*`) | Online exams, quizzes, assessments |
| **Microsoft Teams** | `teams.microsoft.com` and all subdomains (`*.teams.microsoft.com`) | Teams-embedded exam sessions |

---

## How It Works

The injection pipeline follows a carefully timed sequence to avoid breaking TestPortal's own page initialization (jQuery 1.11, Bootstrap 3, Alpaca.js form renderer):

```
Page Load Timeline
──────────────────────────────────────────────────────────────
 0s         DOM ready              load event           +3s
 |──────────|──────────────────────|─────── delay ───────|
                                                         ↓
 jQuery ──→ Bootstrap ──→ Alpaca ──→ Form renders    inject
 (sync)      (sync)       (async)   (inputs appear)  anti-tamper
```

1. **`document_idle`** -- Chrome injects `content.js` (ISOLATED world) after the DOM is interactive.
2. **`window.load`** -- The content script listens for the `load` event, ensuring all synchronous page scripts have executed.
3. **Async storage read** -- `chrome.storage.local.get()` checks if the shield is enabled. This introduces a natural microtask delay.
4. **3-second delay** -- An explicit `setTimeout(3000)` waits for TestPortal's asynchronous Alpaca.js form rendering to complete. Without this delay, the `hasFocus` `ReferenceError` would crash Alpaca's initialization and freeze the Test Start Form spinner.
5. **DOM `<script>` injection** -- A `<script src="chrome-extension://...anti-anti-tamper.js">` tag is appended to `document.documentElement`. The `src` URL is generated by `chrome.runtime.getURL()` and served from `web_accessible_resources`.
6. **Self-cleanup** -- On `script.onload`, the `<script>` element is removed from the DOM, leaving no extension-related nodes for TestPortal to discover.

---

## Installation

### Option 1: Load Pre-built Release *(Recommended)*

1. Download the latest `.zip` archive from [**Releases**](https://github.com/quwngdwat/testportal-shield/releases) and extract it.
2. Open your Chromium browser's extensions page:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
   - Brave: `brave://extensions/`
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted `dist/` folder.
5. Pin **TestPortal Shield** to your toolbar for one-click access.

### Option 2: Build from Source

Follow the steps in [Build from Source](#build-from-source).

---

## Usage

1. **Enable Protection** -- Click the **TestPortal Shield** toolbar icon and flip the toggle to green. The status label changes to `Protection Active` and the session timer begins.
2. **Open Exam** -- Navigate to a supported TestPortal or Teams page. The toolbar icon displays a green `ON` badge, and the popup shows a green status dot with a `SUPPORTED` badge next to the active hostname.
3. **Take the Exam** -- The anti-tamper script activates approximately 3 seconds after the page fully loads. You can safely switch tabs, check references, or use other windows without triggering TestPortal's focus-loss alerts.
4. **Disable** -- Click the toggle again to turn protection off. The status changes to `Not Protected` and the session timer resets.

> [!TIP]
> Enable the shield **before** navigating to the exam page. If you enable it on an already-loaded page, press **F5** to reload so the content script can inject the anti-tamper at the correct time.

> [!NOTE]
> On the Test Start Form page (where you enter your name), the form inputs may take a few seconds to appear while Alpaca.js renders them. This is normal TestPortal behavior. The anti-tamper script waits for the form to finish rendering before activating.

---

## Architecture

```mermaid
flowchart TD
    A["Popup UI<br/>(React 18, 310x256)"] <-->|"Read & toggle state"| B["chrome.storage.local"]
    B <-->|"Sync ON badge"| C["Background Service Worker"]
    B -->|"Read config on load"| D["Content Script<br/>(ISOLATED world, document_idle)"]
    D -->|"1. Wait for window.load"| D1["2. Async storage read"]
    D1 -->|"3. setTimeout 3000ms"| D2["4. Create script tag"]
    D2 -->|"chrome.runtime.getURL"| E["anti-anti-tamper.js<br/>(MAIN WORLD via web_accessible_resources)"]
    E -->|"script.onload → remove()"| F["No DOM trace"]

    subgraph Guards["Page-World Overrides"]
        G1["window.logToServer → () => false"]
        G2["document.hasFocus getter → throw ReferenceError"]
        G3["window error listener → return true"]
    end

    E --> Guards
```

<details>
<summary><strong>Project Structure</strong></summary>

```text
testportal-shield/
├── .github/
│   └── workflows/
│       └── ci.yml                # GitHub Actions: typecheck → test → build
├── public/
│   ├── manifest.json             # Chrome Extension Manifest V3
│   └── anti-anti-tamper.js       # Page-world anti-tamper script (MAIN WORLD)
├── src/
│   ├── main.tsx                  # React entry point (mounts <App/> to #root)
│   ├── App.tsx                   # Dark popup UI with toggle, timer, animations
│   ├── hooks/
│   │   └── useShieldConfig.ts    # React hook: chrome.storage sync + active tab
│   ├── types/
│   │   └── config.ts             # ShieldConfig type, parseShieldConfig(), isHostSupported()
│   └── extension/
│       ├── background.ts         # MV3 service worker (badge sync, storage init)
│       └── content.ts            # Deferred anti-tamper injection via DOM <script> tag
├── tests/
│   └── config.test.ts            # Unit tests for config parsing and host matching
├── scripts/
│   └── postbuild.mjs             # esbuild IIFE bundler + procedural icon generator
├── popup.html                    # Popup shell with CSS animations (system font stack)
├── package.json                  # Scripts: dev, build, typecheck, test
├── tsconfig.json
└── vite.config.ts
```

</details>

<details>
<summary><strong>Manifest Permissions</strong></summary>

| Permission | Purpose |
| :--- | :--- |
| `storage` | Persist enabled/disabled state and `enabledSince` timestamp |
| `activeTab` | Query the active tab's URL to display hostname in popup |
| `tabs` | Listen for tab changes to update popup state in real time |

The extension does **not** request `scripting`, `webRequest`, `webRequestBlocking`, or `<all_urls>` permissions. `host_permissions` are limited to TestPortal and Teams domains only.

</details>

<details>
<summary><strong>Build Output</strong></summary>

| Artifact | Purpose | Size |
| :--- | :--- | :---: |
| `popup.html` | Popup HTML shell with inline CSS animations | 3.5 KB |
| `assets/popup-*.js` | React 18 popup bundle (minified) | 151.6 KB (49 KB gzip) |
| `content.js` | Self-contained IIFE content script | 0.9 KB |
| `background.js` | Self-contained IIFE service worker | 0.8 KB |
| `anti-anti-tamper.js` | Page-world protection script | 0.5 KB |
| `manifest.json` | Extension manifest | 1.5 KB |
| `icons/icon{16,48,128}.png` | Procedurally generated infinity-loop icons | 25.1 KB total |

</details>

---

## Build from Source

**Prerequisites:** [Node.js](https://nodejs.org/) v18 or later

```bash
git clone https://github.com/quwngdwat/testportal-shield.git
cd testportal-shield

npm install
npm run typecheck   # TypeScript strict mode check
npm test            # Unit tests (Node.js built-in test runner)
npm run build       # Vite build + esbuild postbuild + icon generation
```

The production extension is emitted to `dist/`. Load `dist/` as an unpacked extension in `chrome://extensions/`.

<details>
<summary><strong>Available Scripts</strong></summary>

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `vite` | Start Vite dev server for popup UI development |
| `typecheck` | `tsc --noEmit` | Run TypeScript compiler in strict check-only mode |
| `test` | `node --test tests/*.test.ts` | Run unit tests using Node.js native test runner |
| `build` | `vite build && node scripts/postbuild.mjs` | Production build: Vite bundles popup, esbuild bundles content.js and background.js as self-contained IIFEs, then generates PNG icons procedurally |

</details>

---

## Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Popup UI** | React 18, TypeScript 5, Vite 5 | CSS-in-JS styles, system font stack, `setInterval`-based timer |
| **Extension Scripts** | esbuild (self-contained IIFE) | Content script and background bundled separately from Vite |
| **State Management** | `chrome.storage.local` | Bidirectional sync via `onChanged` listener across all contexts |
| **Tab APIs** | `chrome.tabs`, `chrome.action` | Active tab hostname query, badge text/color updates |
| **Injection** | DOM `<script>` + `web_accessible_resources` | Stealth injection matching testportal-gpt pattern |
| **Icons** | Procedural SDF rendering | Infinity-loop lemniscate with emerald gradient, generated in `postbuild.mjs` |
| **Testing** | Node.js native test runner | `node:test` + `node:assert/strict` for config validation |
| **CI/CD** | GitHub Actions | Automated typecheck, test, and build on push/PR to `main` |

---

## Troubleshooting

<details>
<summary><strong>Test Start Form shows a spinner and never loads inputs</strong></summary>

This can happen if Edge's **Tracking Prevention** blocks TestPortal's jQuery or analytics scripts. The anti-tamper script has a 3-second delay to avoid this, but if the form still doesn't load:

1. Click the shield/lock icon in the address bar on the TestPortal page.
2. Disable **Tracking Prevention** for this site.
3. Alternatively, go to `edge://settings/privacy` and set Tracking Prevention to **Basic**.
4. Reload the page.

</details>

<details>
<summary><strong>TestPortal shows "Switch off plugins or change your browser"</strong></summary>

This block page (`DspUnsupportedBrowserPlugins.html`) is triggered by TestPortal's plugin-detection check. If you see it despite having the shield enabled:

1. Ensure the popup shows `Protection Active` with a green `SUPPORTED` badge.
2. Reload the page -- the anti-tamper script must inject at page load time.
3. If the issue persists, disable Edge Tracking Prevention for the site (see above). Blocked analytics scripts can sometimes trigger the same error page.

</details>

<details>
<summary><strong>Console shows "ReferenceError: $ is not defined"</strong></summary>

This error appears when Edge Tracking Prevention blocks scripts that TestPortal depends on (NewRelic, Google Analytics). It is not caused by the extension. Set Tracking Prevention to **Basic** or disable it for the TestPortal domain.

</details>

---

## FAQ

<details>
<summary><strong>How does this differ from testportal-gpt?</strong></summary>

TestPortal Shield uses the same proven injection technique and anti-tamper logic as [testportal-gpt](https://github.com/danrog303/testportal-gpt) (DOM `<script>` tag via `web_accessible_resources`, `ReferenceError` on `hasFocus`). The key differences:

- Strips all AI/auto-solve features -- no API keys, no LLM integration.
- Adds a deferred injection delay to prevent breaking TestPortal's Alpaca.js form renderer.
- Provides a custom dark-themed popup UI with session timer and hostname detection.
- Includes config validation, unit tests, and CI/CD pipeline.

</details>

<details>
<summary><strong>How do I verify the shield is active?</strong></summary>

Three indicators:
1. **Toolbar badge** -- Green `ON` badge on the extension icon.
2. **Popup status** -- Green dot + `Protection Active` label + running timer.
3. **DevTools Console** -- No `DspUnsupportedBrowserPlugins.html` redirect, and the exam page loads normally.

</details>

<details>
<summary><strong>Which browsers are supported?</strong></summary>

Any Chromium-based browser supporting Manifest V3: **Google Chrome 102+**, **Microsoft Edge 102+**, **Brave**, **Opera**, and **Vivaldi**.

Firefox is not supported (Manifest V3 compatibility differences).

</details>

<details>
<summary><strong>Does this bypass desktop proctoring software?</strong></summary>

**No.** TestPortal Shield only neutralizes web-based JavaScript focus, visibility, and tamper checks running inside the browser tab. It does not affect:
- Desktop proctoring tools (ProctorU, Respondus LockDown Browser, ExamSoft)
- Screen recording or webcam monitoring
- OS-level application monitoring

</details>

<details>
<summary><strong>Can TestPortal detect this extension?</strong></summary>

The extension uses stealth injection techniques specifically designed to avoid detection:
- No `chrome.scripting` MAIN-world registration (which leaves detectable traces).
- The injected `<script>` tag is removed immediately after execution.
- No `scripting` permission in the manifest.
- The `ReferenceError` bypass causes TestPortal's own detection logic to skip the block page.

However, no bypass is guaranteed to work indefinitely. TestPortal may update its detection methods at any time.

</details>

---

## Disclaimer

> [!CAUTION]
> **For educational and research purposes only.**
> This project is not affiliated with, endorsed by, or sponsored by TestPortal or Microsoft. The author assumes no responsibility for academic penalties, account suspensions, or policy violations resulting from the use of this software. Users assume all risks associated with its use.

---

<div align="center">
  <sub>Licensed under the <a href="LICENSE">MIT License</a></sub>
</div>
