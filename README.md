<div align="center">

# 🛡️ TestPortal Shield

**Lightweight Manifest V3 extension that neutralizes anti-tamper & focus-detection on TestPortal and Microsoft Teams web exams.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-45B36B?style=for-the-badge&logo=googlechrome&logoColor=white)](#-tech-stack)
[![React 18](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#-tech-stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#-tech-stack)
[![License: MIT](https://img.shields.io/badge/License-MIT-45B36B?style=for-the-badge)](LICENSE)

[Features](#-features) •
[Installation](#-installation) •
[How to Use](#-how-to-use) •
[Architecture](#-architecture) •
[Build](#-build-from-source) •
[FAQ](#-faq)

</div>

---

## ✨ Features

- **One-Click Toggle** — Clean dark popup with a single ON/OFF switch, live `HH:MM:SS` uptime timer, and active tab detection.
- **Zero AI & Zero Network** — 100% local execution. No API keys, no accounts, no external requests, and ~144 KB popup bundle.
- **`logToServer()` Blocker** — Traps `window.logToServer` with a non-configurable getter/setter so leave-page telemetry never fires.
- **`document.hasFocus()` Override** — Locks `Document.prototype.hasFocus` to always return `true`, bypassing *"honest respondent"* checks.
- **Visibility State Masking** — Keeps `document.visibilityState` as `"visible"` and `document.hidden` as `false` at all times.
- **Focus-Loss Event Suppression** — Captures and stops `blur`, `focusout`, `visibilitychange`, `webkitvisibilitychange`, and `mouseleave` before page scripts run.
- **`onvisibilitychange` & Error Traps** — Prevents pages from attaching visibility handlers or reporting tamper-check errors.
- **Instant Badge Sync** — Displays a green `ON` badge on the extension icon while protection is active.

### 🌐 Supported Platforms

| Platform | Domains Covered |
| :--- | :--- |
| **TestPortal** | `testportal.net`, `testportal.pl`, `testportal.com` *(and all subdomains)* |
| **Microsoft Teams** | `teams.microsoft.com` *(web exam / embedded tabs)* |

---

## 📦 Installation

### Option 1: Load Pre-built Release *(Recommended)*

1. Download the latest `.zip` from [**Releases**](https://github.com/quwngdwat/testportal-shield/releases) and extract it.
2. Open your Chromium browser's extensions page:
   `chrome://extensions/` *(or `edge://extensions/`, `brave://extensions/`)*
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder.
5. Pin **TestPortal Shield** to your toolbar for quick access.

### Option 2: Build from Source

See [Build from Source](#-build-from-source) below.

---

## 🚀 How to Use

1. **Turn ON** — Click the **TestPortal Shield** icon in your toolbar and flip the toggle switch to green.
2. **Open Exam** — Navigate to your TestPortal or Teams exam page. The green `ON` badge confirms the shield is armed.
3. **Done** — You can switch tabs or windows without triggering focus-loss warnings. Toggle it OFF when finished.

> [!TIP]
> Enable the shield **before** opening the exam page. If you turn it on after the page has already loaded, press `F5` once so the script injects before the page's own scripts run.

---

## ⚙️ Architecture

```mermaid
flowchart TD
    A["Popup UI (React 18)"] <-->|"Sync enabled state"| B["chrome.storage.local"]
    B <-->|"Update ON badge"| C["Background Service Worker"]
    B -->|"onChanged / initial load"| D["Content Script (document_start)"]
    D -->|"Prepend script tag"| E["anti-anti-tamper.js (MAIN WORLD)"]

    subgraph Guards["Active Page-World Protections"]
        G1["window.logToServer → noop"]
        G2["Document.prototype.hasFocus() → true"]
        G3["visibilityState → 'visible' | hidden → false"]
        G4["Block blur / focusout / visibilitychange / mouseleave"]
        G5["Trap onvisibilitychange & suppress error events"]
    end

    E --> Guards
```

<details>
<summary><strong>📁 Project Structure</strong></summary>

```text
testportal-shield/
├── public/
│   ├── manifest.json             # Chrome Extension Manifest V3
│   └── anti-anti-tamper.js       # Page-world anti-tamper script (MAIN WORLD)
├── src/
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Compact dark popup UI
│   ├── hooks/
│   │   └── useShieldConfig.ts    # Synced chrome.storage hook
│   ├── types/
│   │   └── config.ts             # Config types & supported host matcher
│   └── extension/
│       ├── background.ts         # MV3 service worker (badge sync)
│       └── content.ts            # Injects anti-anti-tamper.js at document_start
├── scripts/
│   └── postbuild.mjs             # Bundles IIFE scripts & generates PNG icons
├── popup.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

</details>

---

## 🔧 Build from Source

**Prerequisites:** [Node.js](https://nodejs.org/) v18+

```bash
git clone https://github.com/quwngdwat/testportal-shield.git
cd testportal-shield

npm install
npm run typecheck
npm run build
```

The production extension will be generated in `dist/`. Load the `dist/` folder via **Load unpacked** in `chrome://extensions/`.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Popup UI** | React 18, TypeScript 5, Vite 5 |
| **Extension Scripts** | esbuild (self-contained IIFE), Manifest V3 |
| **State & Sync** | `chrome.storage.local` + `chrome.tabs` |

---

## ❓ FAQ

<details>
<summary><strong>How do I verify the shield is active on an exam page?</strong></summary>

Open DevTools (`F12`) → **Console** tab on the exam page. You should see:
`[TestPortal Shield] Anti-tamper protection active`

</details>

<details>
<summary><strong>Which browsers are supported?</strong></summary>

Any Chromium-based browser supporting Manifest V3: **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera**, and **Vivaldi**.

</details>

<details>
<summary><strong>Does this bypass desktop proctoring software (ProctorU, Respondus, etc.)?</strong></summary>

**No.** It only neutralizes web-based JavaScript focus and visibility checks inside the browser.

</details>

---

## ⚠️ Disclaimer

> [!CAUTION]
> **For educational and research purposes only.**
> This project is not affiliated with TestPortal or Microsoft Teams. The author is not responsible for any academic penalties or policy violations resulting from misuse. Use responsibly and at your own risk.

---

<div align="center">
  <sub>Licensed under the <a href="LICENSE">MIT License</a></sub>
</div>
