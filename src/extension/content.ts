/*
 * Content script – runs in ISOLATED world at document_idle.
 * Waits for window "load" + a delay so jQuery/Alpaca form initialization
 * completes before the anti-tamper script overrides hasFocus.
 */

import {
  isHostSupported,
  parseShieldConfig,
  SHIELD_CONFIG_KEY
} from "../types/config";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

window.addEventListener("load", async () => {
  try {
    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config = parseShieldConfig(result?.[SHIELD_CONFIG_KEY]);

    if (!config.enabled) return;
    if (!isHostSupported(window.location.hostname)) return;

    // Wait for jQuery + Alpaca form init to complete before overriding hasFocus.
    // TestPortal uses Alpaca.js (jQuery-based) to render start form fields;
    // injecting too early kills jQuery init chain via the ReferenceError.
    await delay(3000);

    const script = document.createElement("script");
    script.src = chrome.runtime.getURL("anti-anti-tamper.js");
    document.documentElement.appendChild(script);
    script.onload = () => script.remove();
  } catch {
    // Silently fail
  }
});
