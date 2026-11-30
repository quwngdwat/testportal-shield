/*
 * Background service worker.
 * Only handles badge state and storage init.
 * NO chrome.scripting content script registration – anti-tamper injection
 * is done from the content script via DOM <script> tag, same as testportal-gpt.
 */

import {
  DEFAULT_SHIELD_CONFIG,
  SHIELD_CONFIG_KEY,
  type ShieldConfig
} from "../types/config";

async function syncBadge(config: ShieldConfig) {
  try {
    if (config.enabled) {
      await chrome.action.setBadgeText({ text: "ON" });
      await chrome.action.setBadgeBackgroundColor({ color: "#45B36B" });
      await chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
    } else {
      await chrome.action.setBadgeText({ text: "" });
    }
  } catch (err) {
    // Badge API may not be available in all contexts
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
  const config: ShieldConfig = {
    ...DEFAULT_SHIELD_CONFIG,
    ...(existing?.[SHIELD_CONFIG_KEY] || {})
  };
  if (!existing?.[SHIELD_CONFIG_KEY]) {
    await chrome.storage.local.set({ [SHIELD_CONFIG_KEY]: config });
  }
  await syncBadge(config);
});

chrome.runtime.onStartup.addListener(async () => {
  const existing = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
  const config: ShieldConfig = {
    ...DEFAULT_SHIELD_CONFIG,
    ...(existing?.[SHIELD_CONFIG_KEY] || {})
  };
  await syncBadge(config);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes[SHIELD_CONFIG_KEY]) return;
  const nextConfig: ShieldConfig = {
    ...DEFAULT_SHIELD_CONFIG,
    ...(changes[SHIELD_CONFIG_KEY].newValue || {})
  };
  syncBadge(nextConfig);
});
