import {
  DEFAULT_SHIELD_CONFIG,
  SHIELD_CONFIG_KEY,
  type ShieldConfig
} from "../types/config";

const MAIN_SCRIPT_ID = "tp-shield-main-world";

const TARGET_MATCHES = [
  "https://testportal.pl/*",
  "https://testportal.net/*",
  "https://testportal.com/*",
  "https://*.testportal.pl/*",
  "https://*.testportal.net/*",
  "https://*.testportal.com/*",
  "https://teams.microsoft.com/*"
];

async function syncMainWorldScripts(enabled: boolean) {
  try {
    const existing = await chrome.scripting.getRegisteredContentScripts({
      ids: [MAIN_SCRIPT_ID]
    });
    if (enabled) {
      if (existing.length === 0) {
        await chrome.scripting.registerContentScripts([
          {
            id: MAIN_SCRIPT_ID,
            matches: TARGET_MATCHES,
            js: ["anti-anti-tamper.js"],
            runAt: "document_start",
            world: "MAIN",
            allFrames: true
          }
        ]);
      }
      const tabs = await chrome.tabs.query({ url: TARGET_MATCHES });
      for (const tab of tabs) {
        if (tab.id) {
          chrome.scripting
            .executeScript({
              target: { tabId: tab.id, allFrames: true },
              files: ["anti-anti-tamper.js"],
              world: "MAIN"
            })
            .catch(() => {});
        }
      }
    } else if (existing.length > 0) {
      await chrome.scripting.unregisterContentScripts({ ids: [MAIN_SCRIPT_ID] });
    }
  } catch (err) {
    console.warn("[TestPortal Shield] Script registration failed:", err);
  }
}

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
    console.warn("[TestPortal Shield] Badge update failed:", err);
  }
  await syncMainWorldScripts(config.enabled);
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
