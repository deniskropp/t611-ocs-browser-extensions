import type { SiteId } from "./adapters.ts";

export type DisplaySettings = {
  enabled: boolean;
  outlineOpen: boolean;
  collapseByDefault: boolean;
  normalizeLegacy: boolean;
  showUnknown: boolean;
  sites: Record<SiteId, boolean>;
};

export const DEFAULT_SETTINGS: DisplaySettings = {
  enabled: true,
  outlineOpen: true,
  collapseByDefault: false,
  normalizeLegacy: false,
  showUnknown: false,
  sites: { grok: true, chatgpt: true, claude: true, gemini: true },
};

const KEY = "ocs-display-settings-v2";

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function loadSettings(): DisplaySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    const sites: Partial<DisplaySettings["sites"]> = parsed.sites ?? {};
    return {
      enabled: asBool(parsed.enabled, DEFAULT_SETTINGS.enabled),
      outlineOpen: asBool(parsed.outlineOpen, DEFAULT_SETTINGS.outlineOpen),
      collapseByDefault: asBool(parsed.collapseByDefault, DEFAULT_SETTINGS.collapseByDefault),
      normalizeLegacy: asBool(parsed.normalizeLegacy, DEFAULT_SETTINGS.normalizeLegacy),
      showUnknown: asBool(parsed.showUnknown, DEFAULT_SETTINGS.showUnknown),
      sites: {
        grok: asBool(sites.grok, true),
        chatgpt: asBool(sites.chatgpt, true),
        claude: asBool(sites.claude, true),
        gemini: asBool(sites.gemini, true),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DisplaySettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
