/*
 * Injected into MAIN WORLD at document_start via chrome.scripting.
 * Minimal, clean overrides matching testportal-gpt without Function.prototype.toString tampering.
 */
(function () {
  "use strict";
  if (window.__tpShieldActive) return;
  window.__tpShieldActive = true;

  // 1. Neutralize logToServer
  window.logToServer = function () {
    return false;
  };

  // 2. Document.prototype.hasFocus -> true
  try {
    Document.prototype.hasFocus = function () {
      return true;
    };
  } catch (_) {}

  // 3. Suppress focus-loss / visibility events
  var blocked = ["visibilitychange", "webkitvisibilitychange", "blur", "mouseleave", "focusout"];
  function stop(e) {
    e.stopImmediatePropagation();
    e.stopPropagation();
  }
  for (var i = 0; i < blocked.length; i++) {
    window.addEventListener(blocked[i], stop, true);
    document.addEventListener(blocked[i], stop, true);
  }

  // 4. Override visibilityState & hidden on document
  try {
    Object.defineProperty(document, "visibilityState", {
      get: function () { return "visible"; },
      configurable: true
    });
    Object.defineProperty(document, "hidden", {
      get: function () { return false; },
      configurable: true
    });
  } catch (_) {}
})();
