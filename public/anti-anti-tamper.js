/*
 * Injected into the MAIN WORLD to neutralize TestPortal / Teams tamper checks.
 * Must run before any page script – injected via <script> tag at document_start.
 *
 * Guards:
 *   1. logToServer()          → returns false, blocks server-side telemetry
 *   2. document.hasFocus()    → always returns true (not throw, which some pages catch)
 *   3. document.hidden / visibilityState → always false / "visible"
 *   4. blur / visibilitychange / mouseleave events → captured & stopped
 *   5. window.onerror / error listener → suppressed
 *   6. document.onvisibilitychange setter → trapped
 */
(function () {
  "use strict";
  if (window.__testportalShieldInjected) return;
  window.__testportalShieldInjected = true;

  // ── 1. Block logToServer ───────────────────────────────
  var noop = function () { return false; };
  try {
    window.logToServer = noop;
    Object.defineProperty(window, "logToServer", {
      get: function () { return noop; },
      set: function () {},
      configurable: false
    });
  } catch (_) {}

  // ── 2. document.hasFocus() → always true ───────────────
  try {
    Document.prototype.hasFocus = function () { return true; };
    Object.defineProperty(Document.prototype, "hasFocus", {
      value: function () { return true; },
      writable: false,
      configurable: false
    });
  } catch (_) {}

  // ── 3. visibilityState & hidden ────────────────────────
  try {
    Object.defineProperty(document, "visibilityState", {
      get: function () { return "visible"; },
      configurable: false
    });
    Object.defineProperty(document, "hidden", {
      get: function () { return false; },
      configurable: false
    });
  } catch (_) {}

  // ── 4. Block focus-loss events ─────────────────────────
  var blocked = ["visibilitychange", "webkitvisibilitychange", "blur", "mouseleave", "focusout"];
  function stop(e) { e.stopImmediatePropagation(); e.stopPropagation(); }
  for (var i = 0; i < blocked.length; i++) {
    window.addEventListener(blocked[i], stop, true);
    document.addEventListener(blocked[i], stop, true);
  }

  // Trap onvisibilitychange setter
  try {
    Object.defineProperty(document, "onvisibilitychange", {
      get: function () { return null; },
      set: function () {},
      configurable: false
    });
  } catch (_) {}

  // ── 5. Suppress error reporting ────────────────────────
  window.addEventListener("error", function (e) {
    e.stopImmediatePropagation();
    return true;
  }, true);

  // ── 6. Console confirmation ────────────────────────────
  console.log(
    "%c[TestPortal Shield]%c Anti-tamper protection active",
    "color:#45B36B;font-weight:bold",
    "color:inherit"
  );
})();
