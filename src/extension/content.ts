import {
  DEFAULT_SHIELD_CONFIG,
  isHostSupported,
  SHIELD_CONFIG_KEY,
  type ShieldConfig
} from "../types/config";

let injected = false;

function injectOnce() {
  if (injected) return;
  if (document.getElementById("testportal-shield-script")) return;
  injected = true;

  const script = document.createElement("script");
  script.id = "testportal-shield-script";
  script.src = chrome.runtime.getURL("anti-anti-tamper.js");

  // Inject as early as possible – before any page script runs
  const target = document.documentElement || document.head || document.body;
  if (target) {
    target.prepend(script);           // ← prepend, not append
    script.onload = () => script.remove();
  }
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

    injectOnce();
  } catch (err) {
    console.warn("[TestPortal Shield] Content script error:", err);
  }
}

// Run immediately at document_start
evaluate();

// Also react to live toggles from the popup without requiring reload
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes[SHIELD_CONFIG_KEY]) return;
  const next: ShieldConfig = {
    ...DEFAULT_SHIELD_CONFIG,
    ...(changes[SHIELD_CONFIG_KEY].newValue || {})
  };
  if (next.enabled && isHostSupported(window.location.hostname)) {
    injectOnce();
  }
});
