export interface ShieldConfig {
  enabled: boolean;
  enabledSince: number | null;
}

export const SHIELD_CONFIG_KEY = "testportal_shield_config_v1";

export const DEFAULT_SHIELD_CONFIG: ShieldConfig = {
  enabled: false,
  enabledSince: null
};

const SUPPORTED_PATTERNS = [
  "testportal.net",
  "testportal.pl",
  "testportal.com",
  "teams.microsoft.com"
];

/**
 * Validates and normalizes untrusted config data from storage.
 * Falls back to defaults for any missing or malformed field.
 */
export function parseShieldConfig(raw: unknown): ShieldConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SHIELD_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : false;
  const enabledSince =
    enabled &&
    typeof obj.enabledSince === "number" &&
    Number.isFinite(obj.enabledSince) &&
    obj.enabledSince > 0
      ? obj.enabledSince
      : null;

  return { enabled, enabledSince };
}

export function isHostSupported(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  return SUPPORTED_PATTERNS.some(
    (pattern) => host === pattern || host.endsWith("." + pattern)
  );
}
