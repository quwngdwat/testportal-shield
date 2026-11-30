<div align="center">

# TestPortal Shield

**Minimalist Manifest V3 browser extension for studying TestPortal's client-side anti-tamper and plugin-detection checks.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-45B36B?style=for-the-badge&logo=googlechrome&logoColor=white)](#tech-stack)
[![React 18](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#tech-stack)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#tech-stack)
[![Vite 5](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#tech-stack)
[![CI](https://img.shields.io/github/actions/workflow/status/quwngdwat/testportal-shield/ci.yml?branch=main&style=for-the-badge&label=CI&logo=githubactions&logoColor=white)](https://github.com/quwngdwat/testportal-shield/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-45B36B?style=for-the-badge)](LICENSE)

[Overview](#overview) |
[Protection Matrix](#protection-matrix) |
[How It Works](#how-it-works) |
[Build & Install](#build-and-install) |
[Usage](#usage) |
[Architecture](#architecture) |
[Troubleshooting](#troubleshooting) |
[FAQ](#faq)

</div>

---

## Overview

TestPortal Shield is a lightweight, offline-first Manifest V3 extension built for simplicity and minimal permissions. It removes all AI dependencies and external network calls -- delivering a **single-toggle** dark popup (`310 x 256`), a live `HH:MM:SS` session timer, and a page-world script injection pipeline based on [testportal-gpt](https://github.com/danrog303/testportal-gpt).

### Design Principles

- **Zero External Requests** -- No telemetry, no remote fonts, no API keys, no CDN dependencies, and no accounts required. Everything runs locally.
- **Scoped Resource Exposure** -- `web_accessible_resources` is restricted strictly to supported TestPortal and Teams domains rather than `*://*/*`, preventing unrelated websites from probing for the extension's script.
- **Deferred Execution** -- The page-world script is injected 3 seconds after `window.load` to give TestPortal's jQuery, Bootstrap, and Alpaca.js form libraries time to initialize before `document.hasFocus` is overridden.
- **Persistent State & Badge** -- Syncs the global toggle state across the popup, content script, and service worker via `chrome.storage.local`, displaying a green `ON` badge on the toolbar icon while enabled.
- **Lightweight Footprint** -- Total production bundle (`dist/`) is ~184 KB uncompressed (popup JS bundle is ~49 KB gzipped).

---

## Protection Matrix

The injected page-world script (`public/anti-anti-tamper.js`) applies the three overrides used by `testportal-gpt`:

| Guard | Target | Implementation | Notes |
| :--- | :--- | :--- | :--- |
| **Telemetry Blocker** | `window.logToServer` | Replaced with `() => false` | Neutralizes calls to TestPortal's global `logToServer` helper |
| **Focus Check Override** | `document.hasFocus` | Getter redefined to throw `ReferenceError("antiTestportalFeature")` | Matches `testportal-gpt` so TestPortal's plugin-detection check falls into its error-handling path instead of redirecting to `DspUnsupportedBrowserPlugins.html` |
| **Error Listener** | `window` `"error"` event | Registers `window.addEventListener("error", () => true)` | Mirrors the `testportal-gpt` listener pattern |

> [!IMPORTANT]
> This extension does **not** hook `visibilitychange`, `blur`, `focusout`, or `document.visibilityState` (overriding those properties triggers TestPortal's "Switch off plugins" check). It only applies the three overrides listed above. Do not assume all browser events or server-side checks are disabled.

### Supported Domains

The extension matches the following host patterns (declared in `manifest.json` and validated by `isHostSupported()`):

| Platform | Matched Hosts |
| :--- | :--- |
| **TestPortal** | `testportal.net`, `testportal.pl`, `testportal.com` and all subdomains (`*.testportal.*`) |
| **Microsoft Teams** | `teams.microsoft.com` and all subdomains (`*.teams.microsoft.com`) |

---

## How It Works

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
2. **`window.load`** -- The content script waits for the `load` event so synchronous page scripts finish executing.
3. **Config check** -- `chrome.storage.local.get()` reads and validates the saved configuration via `parseShieldConfig()`.
4. **3-second delay** -- `setTimeout(3000)` waits for TestPortal's asynchronous Alpaca.js form rendering to complete before overriding `document.hasFocus`.
5. **DOM `<script>` injection** -- A `<script>` element pointing to `chrome.runtime.getURL("anti-anti-tamper.js")` is appended to `document.documentElement`, then removed from the DOM in `script.onload`.

---

## Build and Install

**Prerequisites:** [Node.js](https://nodejs.org/) v18 or later

```bash
git clone https://github.com/quwngdwat/testportal-shield.git
cd testportal-shield

npm install
npm run typecheck   # TypeScript strict check
npm test            # Unit tests (config validation & host matching)
npm run build       # Vite popup bundle + esbuild scripts + PNG icons
```

Then load the generated `dist/` folder in your Chromium browser:

1. Open `chrome://extensions/` *(or `edge://extensions/`, `brave://extensions/`)*.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select `dist/`.
4. Pin **TestPortal Shield** to your toolbar for quick access.

<details>
<summary><strong>Available Scripts</strong></summary>

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `vite` | Start Vite dev server for popup UI development |
| `typecheck` | `tsc --noEmit` | Run TypeScript compiler in check-only mode |
| `test` | `node --test tests/*.test.ts` | Run unit tests covering `isHostSupported()` and `parseShieldConfig()` |
| `build` | `vite build && node scripts/postbuild.mjs` | Bundle popup with Vite, bundle `content.js` and `background.js` with esbuild, and generate PNG icons |

</details>

---

## Usage

1. **Toggle Protection** -- Click the **TestPortal Shield** icon and flip the switch on. The toolbar icon displays a global `ON` badge and the popup timer begins counting (`HH:MM:SS`).
2. **Status Indicator** -- When opened on a supported domain while enabled, the popup displays a green dot, `SUPPORTED` badge, and `Protection Active` (indicating the toggle is active on a matched host). On unsupported hosts, it displays `Site Not Supported`.
3. **Disable** -- Click the toggle again to turn the extension off (`Not Protected`) and reset the session timer.

> [!TIP]
> Toggle the extension **before** loading or refreshing (`F5`) a TestPortal page, since `content.ts` checks the configuration on `window.load`.

---

## Architecture

```mermaid
flowchart TD
    A["Popup UI<br/>(React 18, 310x256)"] <-->|"Read & toggle state"| B["chrome.storage.local"]
    B <-->|"Sync global ON badge"| C["Background Service Worker"]
    B -->|"Read config on load"| D["Content Script<br/>(ISOLATED world, document_idle)"]
    D -->|"1. Wait for window.load"| D1["2. Validate config"]
    D1 -->|"3. setTimeout 3000ms"| D2["4. Append script tag"]
    D2 -->|"chrome.runtime.getURL"| E["anti-anti-tamper.js<br/>(MAIN WORLD, scoped to supported hosts)"]
    E -->|"script.onload -> remove()"| F["DOM element cleaned up"]

    subgraph Overrides["Page-World Overrides"]
        G1["window.logToServer -> () => false"]
        G2["document.hasFocus getter -> throw ReferenceError"]
        G3["window error listener -> () => true"]
    end

    E --> Overrides
```

<details>
<summary><strong>Project Structure</strong></summary>

```text
testportal-shield/
├── .github/
│   └── workflows/
│       └── ci.yml                # GitHub Actions: typecheck -> test -> build
├── public/
│   ├── manifest.json             # Chrome Extension Manifest V3
│   └── anti-anti-tamper.js       # Page-world script (MAIN WORLD)
├── src/
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Dark popup UI with toggle, timer, animations
│   ├── hooks/
│   │   └── useShieldConfig.ts    # chrome.storage.local sync + active tab query
│   ├── types/
│   │   └── config.ts             # ShieldConfig type, parseShieldConfig(), isHostSupported()
│   └── extension/
│       ├── background.ts         # MV3 service worker (badge sync & storage init)
│       └── content.ts            # Deferred injection via DOM <script> tag
├── tests/
│   └── config.test.ts            # Unit tests for config parsing and host matching
├── scripts/
│   └── postbuild.mjs             # esbuild IIFE bundler + procedural icon generator
├── popup.html                    # Popup HTML shell with CSS animations
├── package.json
├── tsconfig.json
└── vite.config.ts
```

</details>

<details>
<summary><strong>Manifest Permissions</strong></summary>

| Permission | Purpose |
| :--- | :--- |
| `storage` | Persist `enabled` state and `enabledSince` timestamp in `chrome.storage.local` |
| `activeTab` | Read the active tab's hostname when the user opens the popup |

The extension does **not** request `tabs`, `scripting`, `webRequest`, or `<all_urls>` permissions. `host_permissions` and `web_accessible_resources` are both scoped strictly to TestPortal and Microsoft Teams domains.

</details>

<details>
<summary><strong>Build Output</strong></summary>

| Artifact | Purpose | Size |
| :--- | :--- | :---: |
| `popup.html` | Popup HTML shell with inline CSS animations | 3.5 KB |
| `assets/popup-*.js` | React 18 popup bundle (minified) | 151.6 KB (~49 KB gzip) |
| `content.js` | Self-contained IIFE content script | 0.9 KB |
| `background.js` | Self-contained IIFE service worker | 0.8 KB |
| `anti-anti-tamper.js` | Page-world script | 0.5 KB |
| `manifest.json` | Extension manifest | 1.5 KB |
| `icons/icon{16,48,128}.png` | Procedurally generated infinity-loop icons | 25.1 KB total |

</details>

---

## Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Popup UI** | React 18, TypeScript 5, Vite 5 | CSS-in-JS styles, system font stack, `setInterval`-based timer |
| **Extension Scripts** | esbuild (self-contained IIFE) | `content.js` and `background.js` bundled separately in `postbuild.mjs` |
| **State & Tab APIs** | `chrome.storage.local`, `chrome.tabs`, `chrome.action` | Storage `onChanged` sync, active tab query on popup mount, badge updates |
| **Icons** | Procedural SDF rendering | Infinity-loop lemniscate with emerald gradient generated in `postbuild.mjs` |
| **Testing & CI** | Node.js native test runner + GitHub Actions | Unit tests for config validation & host matching; automated `typecheck`, `test`, `build` |

---

## Troubleshooting

<details>
<summary><strong>Test Start Form shows a spinner and never loads inputs</strong></summary>

If Edge's **Tracking Prevention** blocks TestPortal's jQuery or analytics scripts, Alpaca.js cannot render the form.

1. Click the shield/lock icon in the address bar on the TestPortal page.
2. Disable **Tracking Prevention** for that site (or set Tracking Prevention to **Basic** in `edge://settings/privacy`).
3. Reload the page.

</details>

<details>
<summary><strong>TestPortal shows "Switch off plugins or change your browser"</strong></summary>

1. Confirm the extension is enabled before opening the page and reload (`F5`).
2. Disable Edge **Tracking Prevention** for the TestPortal site, as blocked analytics scripts (`newrelic`, `gtag`) can also trigger this error page.

</details>

---

## FAQ

<details>
<summary><strong>How does this differ from testportal-gpt?</strong></summary>

TestPortal Shield reuses the core `anti-anti-tamper.js` overrides and DOM `<script>` injection pattern from [testportal-gpt](https://github.com/danrog303/testportal-gpt), without any AI/auto-solve features. It adds a dark popup UI with a session timer, scoped `web_accessible_resources`, and a 3-second post-load injection delay to avoid breaking TestPortal's Alpaca.js form initialization.

</details>

<details>
<summary><strong>Which browsers are supported?</strong></summary>

Chromium-based browsers supporting Manifest V3: **Google Chrome 102+**, **Microsoft Edge 102+**, **Brave**, **Opera**, and **Vivaldi**.

</details>

<details>
<summary><strong>What does the test suite cover?</strong></summary>

`npm test` currently runs unit tests in `tests/config.test.ts` covering `isHostSupported()` (valid domains, subdomains, lookalike domains) and `parseShieldConfig()` (malformed/corrupt storage values). Browser runtime injection is verified manually in Edge/Chrome.

</details>

---

## Disclaimer

> [!CAUTION]
> **For educational and research purposes only.**
> This project is intended strictly for studying browser extension architecture and client-side anti-tamper mechanisms. It is not affiliated with TestPortal or Microsoft. Misuse during real assessments may violate academic integrity policies and result in penalties. Users assume all responsibility.

---

<div align="center">
  <sub>Licensed under the <a href="LICENSE">MIT License</a></sub>
</div>
