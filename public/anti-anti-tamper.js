/*
 * Anti-anti-tamper script – injected into page (MAIN) world via <script> tag.
 * Spoofs focus and visibility APIs without throwing exceptions so TestPortal's
 * start form and exam scripts initialize cleanly.
 */
(function () {
  "use strict";
  if (window.__tpShieldActive) return;
  window.__tpShieldActive = true;

  // 1. Neutralize server-side tamper telemetry
  try {
    window.logToServer = function () {
      return false;
    };
  } catch (_) {}

  // 2. Always report window/document as focused
  try {
    Object.defineProperty(Document.prototype, "hasFocus", {
      value: function hasFocus() {
        return true;
      },
      writable: false,
      configurable: true
    });
  } catch (_) {}

  // 3. Always report tab as visible
  try {
    Object.defineProperty(document, "hidden", {
      get: function () {
        return false;
      },
      configurable: true
    });
    Object.defineProperty(document, "visibilityState", {
      get: function () {
        return "visible";
      },
      configurable: true
    });
  } catch (_) {}

  // 4. Block focus-loss and visibility-change events before page listeners fire
  var blockedEvents = [
    "visibilitychange",
    "webkitvisibilitychange",
    "blur",
    "focusout"
  ];
  var stopEvent = function (e) {
    e.stopImmediatePropagation();
  };
  for (var i = 0; i < blockedEvents.length; i++) {
    window.addEventListener(blockedEvents[i], stopEvent, true);
    document.addEventListener(blockedEvents[i], stopEvent, true);
  }
})();
