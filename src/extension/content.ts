/*
 * Content script – runs in ISOLATED world.
 * Waits for window "load" (just like testportal-gpt) before injecting
 * anti-anti-tamper.js so TestPortal's start form and page scripts
 * finish initializing without hitting the hasFocus ReferenceError.
 */

import {
  DEFAULT_SHIELD_CONFIG,
  isHostSupported,
  SHIELD_CONFIG_KEY,
  type ShieldConfig
} from "../types/config";

let injected = false;

function injectAntiAntiTamper() {
  if (injected) return;
  injected = true;

  const target = document.documentElement || document.head || document.body;
  if (!target) return;

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("anti-anti-tamper.js");
  target.appendChild(script);
  script.onload = () => script.remove();
}

async function evaluate() {
  try {
    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config: ShieldConfig = {
      ...DEFAULT_SHIELD_CONFIG,
      ...(result?.[SHIELD_CONFIG_KEY] || {})
    };

    if (!config.enabled) return;
    if (!isHostSupported(window.location.hostname)) return;

    injectAntiAntiTamper();
  } catch {
    // Silently fail
  }
}

if (document.readyState === "complete") {
  evaluate();
} else {
  window.addEventListener("load", () => {
    evaluate();
  });
}

// Also react to live toggles from the popup without requiring reload
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes[SHIELD_CONFIG_KEY]) return;
  const next: ShieldConfig = {
    ...DEFAULT_SHIELD_CONFIG,
    ...(changes[SHIELD_CONFIG_KEY].newValue || {})
  };
  if (next.enabled && isHostSupported(window.location.hostname)) {
    injectAntiAntiTamper();
  }
});
