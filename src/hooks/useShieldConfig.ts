import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SHIELD_CONFIG,
  isHostSupported,
  SHIELD_CONFIG_KEY,
  type ShieldConfig
} from "../types/config";

const chromeStorage =
  typeof chrome !== "undefined" && chrome.storage?.local
    ? chrome.storage.local
    : null;

const chromeTabs =
  typeof chrome !== "undefined" && typeof chrome.tabs?.query === "function"
    ? chrome.tabs
    : null;

export function useShieldConfig() {
  const [config, setConfig] = useState<ShieldConfig>(DEFAULT_SHIELD_CONFIG);
  const [activeHost, setActiveHost] = useState<string | null>(null);
  const mountedRef = useRef(true);

  // ── Load once on mount ──────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;

    (async () => {
      // Config
      if (chromeStorage) {
        const res = await chromeStorage.get(SHIELD_CONFIG_KEY);
        if (mountedRef.current && res?.[SHIELD_CONFIG_KEY]) {
          setConfig({ ...DEFAULT_SHIELD_CONFIG, ...res[SHIELD_CONFIG_KEY] });
        }
      } else {
        try {
          const raw = localStorage.getItem(SHIELD_CONFIG_KEY);
          if (mountedRef.current && raw)
            setConfig({ ...DEFAULT_SHIELD_CONFIG, ...JSON.parse(raw) });
        } catch {}
      }

      // Active tab hostname
      if (chromeTabs) {
        try {
          const [tab] = await chromeTabs.query({
            active: true,
            currentWindow: true
          });
          if (mountedRef.current && tab?.url) {
            const u = new URL(tab.url);
            if (u.protocol === "http:" || u.protocol === "https:")
              setActiveHost(u.hostname);
          }
        } catch {}
      } else if (mountedRef.current) {
        setActiveHost("www.testportal.com"); // dev fallback
      }
    })();

    // Live-sync across popup ↔ content ↔ background
    if (chromeStorage) {
      const onChange = (
        changes: Record<string, chrome.storage.StorageChange>,
        area: string
      ) => {
        if (area === "local" && changes[SHIELD_CONFIG_KEY]?.newValue) {
          setConfig({
            ...DEFAULT_SHIELD_CONFIG,
            ...changes[SHIELD_CONFIG_KEY].newValue
          });
        }
      };
      chrome.storage.onChanged.addListener(onChange);
      return () => {
        mountedRef.current = false;
        chrome.storage.onChanged.removeListener(onChange);
      };
    }

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ── Persist helper ──────────────────────────────────────
  const persist = useCallback((next: ShieldConfig) => {
    if (chromeStorage) {
      chromeStorage.set({ [SHIELD_CONFIG_KEY]: next });
    } else {
      try {
        localStorage.setItem(SHIELD_CONFIG_KEY, JSON.stringify(next));
      } catch {}
    }
  }, []);

  // ── Toggle ──────────────────────────────────────────────
  const toggleEnabled = useCallback(() => {
    setConfig((prev) => {
      const on = !prev.enabled;
      const next: ShieldConfig = {
        enabled: on,
        enabledSince: on ? Date.now() : null
      };
      persist(next);
      return next;
    });
  }, [persist]);

  return {
    config,
    activeHost,
    isCurrentHostSupported: activeHost ? isHostSupported(activeHost) : false,
    toggleEnabled
  };
}
