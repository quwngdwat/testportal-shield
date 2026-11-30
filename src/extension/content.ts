/*
 * Content script – runs in ISOLATED world at document_idle.
 * Skips TestPortal's LoadTestStart page so Alpaca.js renders the start form
 * cleanly, and injects anti-anti-tamper.js on exam pages after window load.
 */

import {
  isHostSupported,
  parseShieldConfig,
  SHIELD_CONFIG_KEY
} from "../types/config";

function isStartFormPage(): boolean {
  return window.location.pathname.toLowerCase().includes("loadteststart");
}

async function run() {
  try {
    if (isStartFormPage()) return;

    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config = parseShieldConfig(result?.[SHIELD_CONFIG_KEY]);

    if (!config.enabled) return;
    if (!isHostSupported(window.location.hostname)) return;

    const target = document.documentElement || document.head || document.body;
    if (!target) return;

    const script = document.createElement("script");
    script.src = chrome.runtime.getURL("anti-anti-tamper.js");
    script.onload = () => script.remove();
    script.onerror = () => script.remove();
    target.appendChild(script);
  } catch {
    // Silently fail
  }
}

if (document.readyState === "complete") {
  run();
} else {
  window.addEventListener("load", () => {
    run();
  });
}
