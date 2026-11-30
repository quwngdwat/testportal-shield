/*
 * Content script – runs in ISOLATED world at document_idle.
 * Mirrors testportal-gpt EXACTLY: listen for window "load", async storage
 * read, then inject <script> tag. Nothing more.
 */

import {
  isHostSupported,
  parseShieldConfig,
  SHIELD_CONFIG_KEY
} from "../types/config";

window.addEventListener("load", async () => {
  try {
    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config = parseShieldConfig(result?.[SHIELD_CONFIG_KEY]);

    if (!config.enabled) return;
    if (!isHostSupported(window.location.hostname)) return;

    const script = document.createElement("script");
    script.src = chrome.runtime.getURL("anti-anti-tamper.js");
    document.documentElement.appendChild(script);
    script.onload = () => script.remove();
  } catch {
    // Silently fail
  }
});
