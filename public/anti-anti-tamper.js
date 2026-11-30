/*
 * Anti-anti-tamper script – injected into page (MAIN) world via <script> tag.
 * Exact same mechanism as danrog303/testportal-gpt.
 */
(function() {
    window.logToServer = () => false;
    Object.defineProperty(document, 'hasFocus', {
        get: () => { throw new ReferenceError("antiTestportalFeature"); },
        configurable: true
    });
    window.addEventListener('error', () => true);
})();
