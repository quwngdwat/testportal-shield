/*
 * Anti-anti-tamper script – injected into page (MAIN) world via <script> tag.
 * Uses the exact danrog303/testportal-gpt mechanism so TestPortal's
 * plugin-detection check does not trigger "Switch off plugins".
 */
(function () {
  window.logToServer = function () {
    return false;
  };
  Object.defineProperty(document, "hasFocus", {
    get: function () {
      throw new ReferenceError("antiTestportalFeature");
    },
    configurable: true
  });
  window.addEventListener("error", function () {
    return true;
  });
})();
