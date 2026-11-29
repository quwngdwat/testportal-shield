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

export function isHostSupported(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SUPPORTED_PATTERNS.some(
    (pattern) => host === pattern || host.endsWith("." + pattern)
  );
}
