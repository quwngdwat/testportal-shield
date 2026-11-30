/*
 * Injected into MAIN WORLD at document_start via chrome.scripting (no DOM tag, no extension URL).
 * Stealthily neutralizes focus/visibility/tamper checks while preserving native descriptors & toString().
 */
(function () {
  "use strict";
  var GUARD = Symbol.for("__tp_s_guard");
  if (window[GUARD]) return;
  Object.defineProperty(window, GUARD, { value: true, enumerable: false, configurable: false });

  // ── Native toString() cloaking ─────────────────────────
  var TOSTRING_MAP = Symbol.for("__tp_s_ts");
  var nativeMap = window[TOSTRING_MAP];
  if (!nativeMap) {
    nativeMap = new WeakMap();
    Object.defineProperty(window, TOSTRING_MAP, { value: nativeMap, enumerable: false });
    var origToString = Function.prototype.toString;
    var hookedToString = function toString() {
      if (nativeMap.has(this)) return nativeMap.get(this);
      return origToString.call(this);
    };
    nativeMap.set(hookedToString, "function toString() { [native code] }");
    Object.defineProperty(Function.prototype, "toString", {
      value: hookedToString,
      writable: true,
      configurable: true
    });
  }

  function cloak(fn, nativeStr) {
    nativeMap.set(fn, nativeStr);
    return fn;
  }

  // ── 1. Neutralize logToServer() ────────────────────────
  var noop = cloak(function logToServer() { return false; }, "function logToServer() { [native code] }");
  try {
    Object.defineProperty(window, "logToServer", {
      get: function () { return noop; },
      set: function () {},
      configurable: true
    });
  } catch (_) {}

  // ── 2. Document.prototype.hasFocus() -> true ───────────
  try {
    var fakeHasFocus = cloak(function hasFocus() { return true; }, "function hasFocus() { [native code] }");
    Object.defineProperty(Document.prototype, "hasFocus", {
      value: fakeHasFocus,
      writable: true,
      enumerable: true,
      configurable: true
    });
  } catch (_) {}

  // ── 3. Document.prototype.visibilityState & hidden ─────
  try {
    var getVis = cloak(function visibilityState() { return "visible"; }, "function get visibilityState() { [native code] }");
    Object.defineProperty(Document.prototype, "visibilityState", {
      get: getVis,
      enumerable: true,
      configurable: true
    });
    var getHidden = cloak(function hidden() { return false; }, "function get hidden() { [native code] }");
    Object.defineProperty(Document.prototype, "hidden", {
      get: getHidden,
      enumerable: true,
      configurable: true
    });
  } catch (_) {}

  // ── 4. Suppress focus-loss events ──────────────────────
  var blocked = ["visibilitychange", "webkitvisibilitychange", "blur", "mouseleave", "focusout"];
  function stop(e) {
    e.stopImmediatePropagation();
    e.stopPropagation();
  }
  for (var i = 0; i < blocked.length; i++) {
    window.addEventListener(blocked[i], stop, true);
    document.addEventListener(blocked[i], stop, true);
  }

  // Trap Document.prototype.onvisibilitychange setter stealthily
  try {
    var getOnVis = cloak(function onvisibilitychange() { return null; }, "function get onvisibilitychange() { [native code] }");
    var setOnVis = cloak(function onvisibilitychange() {}, "function set onvisibilitychange() { [native code] }");
    Object.defineProperty(Document.prototype, "onvisibilitychange", {
      get: getOnVis,
      set: setOnVis,
      enumerable: true,
      configurable: true
    });
  } catch (_) {}
})();
