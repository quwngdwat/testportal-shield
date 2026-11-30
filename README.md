# TestPortal Shield

A lightweight Chrome/Edge extension that bypasses anti-tamper and focus-loss detection on TestPortal and Microsoft Teams web exams — so the platform never knows you switched tabs.

---

## How it works

TestPortal's "Honest Respondent Technology" listens for `blur`, `visibilitychange`, and `document.hasFocus()` to detect when you leave the exam tab. This extension patches those APIs directly in the **page's own JavaScript context** (MAIN world), before the page script runs, so every check always returns "focused" and "visible".

```
document_start
└── MAIN world injection (chrome.scripting API)
    ├── anti-anti-tamper.js   ← patches focus/visibility APIs
    └── net-intercept.js      ← logs XHR / fetch traffic
```

No DOM tags, no `chrome-extension://` URLs in network logs — the extension leaves no detectable fingerprint.

---

## Protection coverage

| Guard | Method patched | Effect |
|---|---|---|
| Tab-blur detection | `document.hasFocus()` on `Document.prototype` | Always returns `true` |
| Visibility check | `document.visibilityState` / `document.hidden` | Always `"visible"` / `false` |
| Event listeners | `blur`, `visibilitychange`, `mouseleave`, `focusout` | Silently swallowed |
| Setter trap | `document.onvisibilitychange` | Assignment ignored |
| Server telemetry | `window.logToServer()` | Returns `false`, never sends |
| All overrides | `Function.prototype.toString` | Reports `[native code]` |

---

## Supported sites

- `testportal.com` and all subdomains
- `testportal.net` and all subdomains
- `testportal.pl` and all subdomains
- `teams.microsoft.com`

---

## Installation

> No build step required — load the pre-built `dist/` folder directly.

1. Clone or download this repository
2. Run `npm install && npm run build` (requires Node 18+)
3. Open `chrome://extensions` or `edge://extensions`
4. Enable **Developer mode** (top-right toggle)
5. Click **Load unpacked** and select the `dist/` folder
6. The infinity-loop icon appears in your toolbar

---

## Build

```bash
npm install
npm run build      # vite build + esbuild + icon generation
npm run typecheck  # TypeScript type check only
```

**Output** in `dist/`:

```
dist/
├── popup.html
├── assets/popup-*.js
├── content.js          # injected into supported pages (isolated world)
├── background.js       # service worker
├── anti-anti-tamper.js # injected into MAIN world
├── net-intercept.js    # XHR/fetch monitor (MAIN world)
├── manifest.json
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Architecture

```
Popup (React)
│
├── useShieldConfig hook
│   └── chrome.storage.local ──► background.js (service worker)
│                                 ├── chrome.action badge ON/OFF
│                                 └── chrome.scripting (register/unregister MAIN-world scripts)
│
└── content.js (isolated world, document_start)
    └── listens for __tpShieldNet events ──► relays to storage for popup display
```

---

## Privacy

- **No data ever leaves your browser.** The extension has no remote server, no analytics, no telemetry.
- Network permissions (`generativelanguage.googleapis.com`, `api.groq.com`, etc.) are declared for a future optional AI-solver feature but are **not used by default**.
- All state is stored locally in `chrome.storage.local`.

---

## FAQ

**Does it work on all TestPortal quizzes?**
Yes — injection happens at `document_start`, before any page script loads.

**Can TestPorttal detect the extension?**
The extension avoids all common fingerprinting vectors: no DOM injection, no `chrome-extension://` resource URLs, and all patched functions report `[native code]` via `toString()`.

**Why does the popup show "Unsupported" on some sites?**
Only the domains listed above have the MAIN-world scripts injected. On other sites the popup UI still works but no protection is active.

**Does it get answers for me?**
No. TestPortal sends no answer data to the browser — answers are validated server-side only after submission.

---

## License

MIT
