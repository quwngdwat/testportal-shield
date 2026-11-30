import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SHIELD_CONFIG,
  isHostSupported,
  parseShieldConfig
} from "../src/types/config.ts";

test("isHostSupported matches TestPortal and Teams domains and subdomains", () => {
  assert.equal(isHostSupported("testportal.net"), true);
  assert.equal(isHostSupported("www.testportal.com"), true);
  assert.equal(isHostSupported("myorg.testportal.pl"), true);
  assert.equal(isHostSupported("teams.microsoft.com"), true);
  assert.equal(isHostSupported("sub.teams.microsoft.com"), true);
  assert.equal(isHostSupported("WWW.TESTPORTAL.NET"), true);
});

test("isHostSupported rejects unrelated or lookalike domains", () => {
  assert.equal(isHostSupported(""), false);
  assert.equal(isHostSupported("google.com"), false);
  assert.equal(isHostSupported("eviltestportal.com"), false);
  assert.equal(isHostSupported("testportal.com.evil.org"), false);
  assert.equal(isHostSupported("microsoft.com"), false);
});

test("parseShieldConfig returns defaults for invalid or malformed values", () => {
  assert.deepEqual(parseShieldConfig(null), DEFAULT_SHIELD_CONFIG);
  assert.deepEqual(parseShieldConfig(undefined), DEFAULT_SHIELD_CONFIG);
  assert.deepEqual(parseShieldConfig("bad"), DEFAULT_SHIELD_CONFIG);
  assert.deepEqual(parseShieldConfig({ enabled: "yes", enabledSince: 123 }), {
    enabled: false,
    enabledSince: null
  });
  assert.deepEqual(parseShieldConfig({ enabled: false, enabledSince: 1700000000 }), {
    enabled: false,
    enabledSince: null
  });
  assert.deepEqual(parseShieldConfig({ enabled: true, enabledSince: -5 }), {
    enabled: true,
    enabledSince: null
  });
});

test("parseShieldConfig preserves valid active config", () => {
  const ts = 1700000000000;
  assert.deepEqual(parseShieldConfig({ enabled: true, enabledSince: ts }), {
    enabled: true,
    enabledSince: ts
  });
});
