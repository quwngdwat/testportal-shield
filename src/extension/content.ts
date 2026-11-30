/*
 * Content script – runs in ISOLATED world.
 * Waits for window "load" AND for any TestPortal start-form spinner to finish
 * rendering its inputs before injecting anti-anti-tamper.js, preventing the
 * hasFocus ReferenceError from freezing the Test Start Form.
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

/**
 * Checks whether TestPortal is still rendering its async start form.
 * If the start-form section exists without inputs yet (spinner visible),
 * we wait until inputs appear so our hasFocus getter does not abort form init.
 */
function isStartFormStillLoading(): boolean {
  const bodyText = document.body?.innerText ?? "";
  const hasStartFormHeading =
    bodyText.includes("TEST START FORM") ||
    bodyText.includes("Start the test");
  if (!hasStartFormHeading) return false;

  const hasFormInputs =
    document.querySelector(
      'input[type="text"], input:not([type="hidden"]), button[type="submit"]'
    ) !== null;
  return !hasFormInputs;
}

function injectWhenReady() {
  if (!isStartFormStillLoading()) {
    injectAntiAntiTamper();
    return;
  }

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    observer.disconnect();
    window.clearTimeout(fallbackTimer);
    injectAntiAntiTamper();
  };

  const observer = new MutationObserver(() => {
    if (!isStartFormStillLoading()) {
      finish();
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Fallback so we never wait forever on unexpected layouts
  const fallbackTimer = window.setTimeout(finish, 4000);
}

async function evaluate() {
  try {
    const result = await chrome.storage.local.get(SHIELD_CONFIG_KEY);
    const config = parseShieldConfig(result?.[SHIELD_CONFIG_KEY]);

    if (!config.enabled) return;
    if (!isHostSupported(window.location.hostname)) return;

    injectWhenReady();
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
    injectWhenReady();
  }
});
