<h1 align="center">🛡️ TestPortal Shield</h1>

<p align="center">
  <strong>Lightweight browser extension that neutralizes anti-tamper & focus-detection mechanisms on TestPortal and Microsoft Teams web exams.</strong>
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-how-to-use">How It Works</a> •
  <a href="#-build-from-source">Build</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-faq">FAQ</a> •
  <a href="#-disclaimer">Disclaimer</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/manifest-v3-blue?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/react-18-61dafb?style=flat-square&logo=react" alt="React 18" />
  <img src="https://img.shields.io/badge/typescript-5-3178c6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/vite-5-646cff?style=flat-square&logo=vite" alt="Vite" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" />
</p>

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **One-click toggle** | Simple ON/OFF switch — no configuration, no API keys, no accounts needed |
| **`logToServer()` blocker** | Intercepts and neutralizes the server-side telemetry function that reports tab-leave events |
| **`document.hasFocus()` override** | Always returns `true`, bypassing the "honest respondent" focus check |
| **Visibility state masking** | Keeps `document.visibilityState` as `"visible"` and `document.hidden` as `false` at all times |
| **Event suppression** | Captures and blocks `blur`, `focusout`, `visibilitychange`, `webkitvisibilitychange`, and `mouseleave` events before the page can react |
| **`onvisibilitychange` trap** | Prevents the page from registering its own visibility change handler via property setter |
| **Error listener suppression** | Stops tamper-check error listeners from firing and reporting |
| **Live uptime timer** | Shows how long the shield has been active with a real-time `HH:MM:SS` counter |
| **Active tab detection** | Displays the current tab's hostname and indicates whether it's a supported site |
| **Badge indicator** | Shows a green `ON` badge on the extension icon when protection is active |
| **Minimal footprint** | Popup JS is only ~144 KB (gzipped ~48 KB), zero external network requests |
| **Manifest V3** | Built on the latest Chrome extension platform for security and performance |

### 🌐 Supported Sites

- `testportal.net` and all subdomains
- `testportal.pl` and all subdomains
- `testportal.com` and all subdomains
- `teams.microsoft.com` (web version)

---

## 📦 Installation

### Method 1: Download from Releases (Recommended)

1. Go to the [**Releases**](../../releases) page
2. Download the latest `testportal-shield-vX.X.X.zip`
3. Unzip the file to a folder on your computer
4. Open your browser and navigate to the extensions page:
   - **Chrome**: `chrome://extensions/`
   - **Edge**: `edge://extensions/`
   - **Brave**: `brave://extensions/`
   - **Opera**: `opera://extensions/`
5. Enable **Developer mode** (toggle in the top-right corner)
6. Click **Load unpacked** and select the unzipped folder
7. Pin the extension by clicking the puzzle icon 🧩 in the toolbar → pin **TestPortal Shield**

### Method 2: Build from Source

See the [Build from Source](#-build-from-source) section below.

---

## 🚀 How to Use

Using TestPortal Shield is dead simple — there are no settings to configure:

### Step 1: Enable the Shield
Click the **TestPortal Shield** icon in your browser toolbar to open the popup. You'll see:
- 🛡️ The shield icon and extension name at the top
- 🟢 The current website's hostname with a status dot
- 🔘 A large toggle switch in the center
- ⏱️ An uptime timer and status text at the bottom

**Click the toggle switch** to turn protection ON.

### Step 2: Open Your Exam
Navigate to your TestPortal exam page (or Microsoft Teams web exam). The extension will automatically:
- Inject the anti-tamper script into the page
- Block all focus-detection and tab-leave monitoring
- Show a green `ON` badge on the extension icon

### Step 3: Take Your Exam
That's it! You can now freely:
- Switch tabs
- Open other windows
- Use other applications
- Minimize the browser

...without the exam platform detecting that you left the page.

### Step 4: Disable When Done
Click the toggle again to turn protection OFF. The timer resets and the badge disappears.

> **💡 Tip:** For best results, enable the shield **before** opening the exam page. If you enable it after the page has loaded, refresh the page (F5) once to ensure the anti-tamper script loads before the exam's detection scripts.

---

## 🔧 Build from Source

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (comes with Node.js)

### Steps

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/testportal-shield.git
cd testportal-shield

# Install dependencies
npm install

# Type-check
npm run typecheck

# Build the extension
npm run build
```

The built extension will be in the `dist/` folder. Load it into your browser following [Installation Method 1](#method-1-download-from-releases-recommended), step 4 onwards.

### Development

```bash
# Start Vite dev server with hot reload
npm run dev
```

Then load `dist/` as an unpacked extension and open the popup. Changes to the popup UI will hot-reload. For content/background script changes, click **Reload** on the extension card in `chrome://extensions/`.

---

## 📁 Project Structure

```
testportal-shield/
├── public/
│   ├── manifest.json             # Chrome Extension Manifest V3
│   └── anti-anti-tamper.js       # Injected into page world (MAIN WORLD)
├── src/
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Popup UI (toggle, timer, status)
│   ├── hooks/
│   │   └── useShieldConfig.ts    # React hook for chrome.storage state
│   ├── types/
│   │   └── config.ts             # TypeScript interfaces & host matching
│   └── extension/
│       ├── background.ts         # Service worker (badge sync)
│       └── content.ts            # Content script (injects anti-tamper)
├── scripts/
│   └── postbuild.mjs             # Bundles content/background + generates icons
├── popup.html                    # Extension popup HTML shell
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Browser Extension                  │
│                                                       │
│  ┌─────────────┐    chrome.storage    ┌────────────┐ │
│  │   Popup UI  │◄──────────────────►  │ Background │ │
│  │  (React 18) │     sync state       │  (Service  │ │
│  │             │                      │   Worker)  │ │
│  └─────────────┘                      └─────┬──────┘ │
│        │                                    │        │
│        │ toggleEnabled()                    │ badge  │
│        ▼                                    ▼        │
│  ┌─────────────────────────────────────────────────┐ │
│  │              chrome.storage.local               │ │
│  │         { enabled: true, enabledSince: ... }    │ │
│  └───────────────────────┬─────────────────────────┘ │
│                          │                            │
│                          │ onChanged                  │
│                          ▼                            │
│  ┌─────────────────────────────────────────────────┐ │
│  │             Content Script                       │ │
│  │  Runs at document_start on supported domains     │ │
│  │  Injects anti-anti-tamper.js via <script> tag    │ │
│  └───────────────────────┬─────────────────────────┘ │
│                          │                            │
│                          │ prepend <script>           │
│                          ▼                            │
│  ┌─────────────────────────────────────────────────┐ │
│  │          anti-anti-tamper.js (MAIN WORLD)        │ │
│  │                                                   │ │
│  │  • logToServer() → noop                          │ │
│  │  • document.hasFocus() → true                    │ │
│  │  • visibilityState → "visible"                   │ │
│  │  • hidden → false                                │ │
│  │  • blur/focusout/visibilitychange → blocked      │ │
│  │  • onvisibilitychange setter → trapped           │ │
│  │  • window error events → suppressed              │ │
│  └─────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

---

## ❓ FAQ

### Does this work on Chrome, Edge, Brave, and Opera?
**Yes.** All Chromium-based browsers support Manifest V3 extensions. Load the `dist/` folder as an unpacked extension.

### Does this work on Firefox?
**Not yet.** Firefox uses a different extension API for Manifest V3. Support may be added in the future.

### Do I need an API key or account?
**No.** TestPortal Shield is 100% offline and local. It does not make any network requests, does not use AI, and does not send any data anywhere.

### Will the exam website know I'm using this?
The extension is designed to be undetectable by the exam page. It operates by overriding JavaScript APIs before the page's own scripts load. However, no tool is 100% guaranteed — use at your own discretion.

### What if I enable the shield after the exam page already loaded?
The anti-tamper script can only inject once per page load. If you enable the shield after the page has loaded, **refresh the page** (F5) for the protection to take effect.

### Does this bypass proctoring software (like ProctorU, Respondus)?
**No.** This extension only targets web-based JavaScript detection (TestPortal's built-in "honest respondent" feature and similar). It does not bypass desktop proctoring software, webcam monitoring, or screen recording tools.

### How do I verify the shield is working?
1. Open the exam page
2. Press `F12` to open Developer Tools
3. Go to the **Console** tab
4. Look for the message: `[TestPortal Shield] Anti-tamper protection active`

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **React 18** | Popup UI rendering |
| **TypeScript 5** | Type-safe codebase |
| **Vite 5** | Fast build & HMR for popup |
| **esbuild** | Bundles content & background scripts as self-contained IIFE |
| **Chrome Extension Manifest V3** | Modern extension platform |
| **chrome.storage.local** | Persistent config across popup, content script, and service worker |

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes and test locally
4. Commit: `git commit -m "Add my feature"`
5. Push: `git push origin feature/my-feature`
6. Open a Pull Request

### Ideas for Contributions
- 🦊 Firefox Manifest V3 support
- 🎨 Custom themes (light mode)
- 📊 Statistics page (total time protected, sessions count)
- 🌍 Additional exam platform support (Moodle, Google Forms, etc.)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## ⚠️ Disclaimer

> **This extension is provided for educational and research purposes only.**
>
> The author is **not responsible** for any consequences resulting from the use of this extension, including but not limited to academic penalties, account suspensions, or violations of institutional policies.
>
> By using this extension, you acknowledge that:
> - You understand the potential risks and consequences
> - You are solely responsible for how you use this tool
> - This extension is not affiliated with TestPortal, Microsoft Teams, or any exam platform
> - Using this tool may violate your institution's academic integrity policies
>
> **Use responsibly and at your own risk.**

---

<p align="center">
  <sub>Built with ❤️ and TypeScript</sub>
</p>
