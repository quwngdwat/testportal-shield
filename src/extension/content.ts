/*
 * Content script – runs in ISOLATED world.
 * Injects the anti-anti-tamper page-world script via a <script> tag,
 * exactly the same way testportal-gpt does it.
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

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("anti-anti-tamper.js");
  document.documentElement.appendChild(script);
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
  } catch (err) {
    // Silently fail – do not log to avoid fingerprinting
  }
}

// Run at document_start to inject before page scripts execute
evaluate();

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
