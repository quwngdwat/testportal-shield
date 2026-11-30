/*
 * Content script – runs in ISOLATED world.
 * Waits for window "load" (just like testportal-gpt) before injecting
 * anti-anti-tamper.js so TestPortal's start form and page scripts
 * finish initializing without hitting the hasFocus ReferenceError.
 */

import {
  isHostSupported,
  parseShieldConfig,
  SHIELD_CONFIG_KEY
} from "../types/config";

let injected = false;
let injecting = false;

function injectAntiAntiTamper() {
  if (injected || injecting) return;

  const target = document.documentElement || document.head || document.body;
  if (!target) return;

  injecting = true;
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("anti-anti-tamper.js");
  script.onload = () => {
    injected = true;
    injecting = false;
    script.remove();
  };
  script.onerror = () => {
    injecting = false;
    script.remove();
  };
  target.appendChild(script);
}

async function evaluate() {
  try {
    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config = parseShieldConfig(result?.[SHIELD_CONFIG_KEY]);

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
  const next = parseShieldConfig(changes[SHIELD_CONFIG_KEY].newValue);
  if (next.enabled && isHostSupported(window.location.hostname)) {
    injectAntiAntiTamper();
  }
});
