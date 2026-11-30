<div align="center">

# TestPortal Shield

**Minimalist Manifest V3 browser extension that neutralizes anti-tamper and focus-loss detection on TestPortal and Microsoft Teams web exams.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-45B36B?style=for-the-badge&logo=googlechrome&logoColor=white)](#tech-stack)
[![React 18](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#tech-stack)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#tech-stack)
[![Vite 5](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#tech-stack)
[![License: MIT](https://img.shields.io/badge/License-MIT-45B36B?style=for-the-badge)](LICENSE)

[Overview](#overview) |
[Protection Matrix](#protection-matrix) |
[Installation](#installation) |
[Usage](#usage) |
[Architecture](#architecture) |
[Build](#build-from-source) |
[FAQ](#faq)

</div>

---

## Overview

TestPortal Shield is a zero-configuration, offline-first Chrome extension built for simplicity and stealth. It removes all AI dependencies, external network calls, and bloated UI frameworks -- delivering a focused **single-toggle** dark popup (`310 x 256`), a live `HH:MM:SS` uptime counter, and page-world anti-tamper injection via DOM script tag from an ISOLATED-world content script.

- **Zero External Requests** -- No telemetry, no remote fonts, no API keys, and no accounts.
- **Lightweight Footprint** -- Total production bundle (`dist/`) is under 155 KB gzipped.
- **Stealth Injection** -- Injects the page-world guard via a DOM `<script>` tag referencing a `web_accessible_resource`, identical to the proven method used by [testportal-gpt](https://github.com/danrog303/testportal-gpt). The injected `<script>` element is removed immediately after execution, leaving no detectable trace in the DOM.
- **Persistent State & Badge** -- Syncs state across the popup, content scripts, and service worker via `chrome.storage.local`, displaying a green `ON` badge when active.

---

## Protection Matrix

| Guard | Target API / Event | Behavior When Active |
| :--- | :--- | :--- |
| **Telemetry Blocker** | `window.logToServer` | Replaced with a `() => false` noop to prevent server-side tamper logging |
| **Focus Spoofing** | `Document.prototype.hasFocus` | Overridden to always return `true` without throwing exceptions |
| **Visibility Masking** | `document.hidden`, `document.visibilityState` | Locked to `false` and `"visible"` respectively |
| **Event Suppression** | `visibilitychange`, `webkitvisibilitychange`, `blur`, `focusout` | Captured on `window` and `document` (`useCapture: true`) with `stopImmediatePropagation()` |

### Supported Domains

| Platform | Matched Hosts |
| :--- | :--- |
| **TestPortal** | `testportal.net`, `testportal.pl`, `testportal.com` *(and all subdomains)* |
| **Microsoft Teams** | `teams.microsoft.com` *(and subdomains)* |

---

## Installation

### Option 1: Load Pre-built Release *(Recommended)*

1. Download the latest `.zip` archive from [**Releases**](https://github.com/quwngdwat/testportal-shield/releases) and extract it.
2. Open your Chromium browser's extensions page:
   `chrome://extensions/` *(or `edge://extensions/`, `brave://extensions/`)*
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder.
5. Pin **TestPortal Shield** to your toolbar for one-click access.

### Option 2: Build from Source

Follow the steps in [Build from Source](#build-from-source).

---

## Usage

1. **Enable Protection** -- Click the **TestPortal Shield** toolbar icon and flip the toggle switch to green (`Protection Active`).
2. **Open Exam** -- Navigate to a supported TestPortal or Teams page. The toolbar icon displays a green `ON` badge and the popup shows a green status dot next to the active hostname.
3. **Disable** -- Click the toggle switch again to turn protection off (`Not Protected`) and reset the session timer.

> [!TIP]
> Enable the shield **before** opening the exam page. If you turn it on after the page has already loaded, press `F5` once so the script injects before the page's own scripts run.

---

## Architecture

```mermaid
flowchart TD
    A["Popup UI (React 18)"] <-->|"Read & toggle state"| B["chrome.storage.local"]
    B <-->|"Sync ON badge"| C["Background Service Worker"]
    B -->|"Initial check & onChanged"| D["Content Script (ISOLATED world, document_idle)"]
    D -->|"DOM script tag + chrome.runtime.getURL"| E["anti-anti-tamper.js (MAIN WORLD)"]
    E -->|"Script self-removes after execution"| F["No DOM trace"]

    subgraph Guards["Page-World Protections"]
        G1["window.logToServer -> noop"]
        G2["Document.prototype.hasFocus() -> true"]
        G3["hidden -> false | visibilityState -> 'visible'"]
        G4["Capture & block blur / focusout / visibilitychange"]
    end

    E --> Guards
```

<details>
<summary><strong>Project Structure</strong></summary>

```text
testportal-shield/
├── public/
│   ├── manifest.json             # Chrome Extension Manifest V3
│   └── anti-anti-tamper.js       # Page-world anti-tamper script (MAIN WORLD)
├── src/
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Compact dark popup UI (310x256)
│   ├── hooks/
│   │   └── useShieldConfig.ts    # Synced chrome.storage + active tab hook
│   ├── types/
│   │   └── config.ts             # Config types & supported host matcher
│   └── extension/
│       ├── background.ts         # MV3 service worker (badge sync only)
│       └── content.ts            # Injects anti-anti-tamper.js via DOM <script> tag
├── scripts/
│   └── postbuild.mjs             # Bundles IIFE scripts & generates PNG icons
├── popup.html                    # Popup HTML shell (system font stack)
├── package.json
├── tsconfig.json
└── vite.config.ts
```

</details>

<details>
<summary><strong>Build Output Breakdown</strong></summary>

| Artifact | Purpose | Approx. Size |
| :--- | :--- | :---: |
| `popup.html` | Popup entry document | `2.7 KB` |
| `assets/popup-*.js` | React 18 popup bundle | `150 KB` (`~49 KB` gzip) |
| `content.js` | Self-contained IIFE content script | `0.6 KB` |
| `background.js` | Self-contained IIFE service worker | `0.5 KB` |
| `anti-anti-tamper.js` | Page-world protection script | `0.3 KB` |
| `icons/icon{16,48,128}.png` | Generated extension icons | `1.7 KB` total |

</details>

---

## Build from Source

**Prerequisites:** [Node.js](https://nodejs.org/) v18 or later

```bash
git clone https://github.com/quwngdwat/testportal-shield.git
cd testportal-shield

npm install
npm run typecheck
npm test
npm run build
```

The production extension is emitted to `dist/`. Load `dist/` via **Load unpacked** in `chrome://extensions/`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Popup UI** | React 18, TypeScript 5, Vite 5 |
| **Extension Scripts** | esbuild (self-contained IIFE), Manifest V3 |
| **State & Tab APIs** | `chrome.storage.local`, `chrome.tabs`, `chrome.action` |
| **Injection Method** | DOM `<script>` tag + `web_accessible_resources` (stealth) |

---

## FAQ

<details>
<summary><strong>How does this differ from testportal-gpt?</strong></summary>

TestPortal Shield uses the same proven injection technique (DOM `<script>` tag via `web_accessible_resources`) as testportal-gpt, but strips out all AI/auto-solve features, providing only the anti-tamper protection layer with a clean dark-themed popup UI.

</details>

<details>
<summary><strong>How do I verify the shield is active on an exam page?</strong></summary>

Check the toolbar icon for a green `ON` badge. You can also open DevTools (`F12`) -> **Console** tab on the exam page to confirm the anti-tamper script has executed.

</details>

<details>
<summary><strong>Which browsers are supported?</strong></summary>

Any Chromium-based browser supporting Manifest V3: **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera**, and **Vivaldi**.

</details>

<details>
<summary><strong>Does this bypass desktop proctoring software (ProctorU, Respondus, etc.)?</strong></summary>

**No.** It only neutralizes web-based JavaScript focus, visibility, and tamper checks inside the browser.

</details>

<details>
<summary><strong>Why does TestPortal still show "Switch off plugins"?</strong></summary>

This is typically caused by Edge's **Tracking Prevention** blocking TestPortal's analytics scripts (NewRelic, Google Analytics). Go to `edge://settings/privacy` -> set Tracking Prevention to **Basic** or disable it for the TestPortal site via the shield icon in the address bar.

</details>

---

## Disclaimer

> [!CAUTION]
> **For educational and research purposes only.**
> This project is not affiliated with TestPortal or Microsoft Teams. The author is not responsible for any academic penalties or policy violations resulting from misuse. Use responsibly and at your own risk.

---

<div align="center">
  <sub>Licensed under the <a href="LICENSE">MIT License</a></sub>
</div>
