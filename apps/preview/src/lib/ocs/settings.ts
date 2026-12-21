import type { SiteId } from "./adapters.ts";

export type ThemeId = "ocs" | "mono" | "high-contrast" | "host";

export const THEMES: readonly { id: ThemeId; label: string }[] = [
  { id: "ocs", label: "OCS" },
  { id: "mono", label: "Mono" },
  { id: "high-contrast", label: "High contrast" },
  { id: "host", label: "Host" },
];

export type DisplaySettings = {
  enabled: boolean;
  outlineOpen: boolean;
  collapseByDefault: boolean;
  normalizeLegacy: boolean;
  showUnknown: boolean;
  overlayEnabled: boolean;
  theme: ThemeId;
  sites: Record<SiteId, boolean>;
  siteCss: Record<SiteId, string>;
};

export const DEFAULT_SETTINGS: DisplaySettings = {
  enabled: true,
  outlineOpen: true,
  collapseByDefault: false,
  normalizeLegacy: false,
  showUnknown: false,
  overlayEnabled: false,
  theme: "ocs",
  sites: {
    grok: true, chatgpt: true, claude: true, gemini: true,
    deepseek: false, openwebui: false, librechat: false,
    perplexity: false, mistral: false, typingmind: false,
  },
  siteCss: {
    grok: "", chatgpt: "", claude: "", gemini: "",
    deepseek: "", openwebui: "", librechat: "",
    perplexity: "", mistral: "", typingmind: "",
  },
};

const KEY = "ocs-display-settings-v2";
const THEME_IDS = new Set<ThemeId>(THEMES.map((theme) => theme.id));

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asTheme(value: unknown): ThemeId {
  return typeof value === "string" && THEME_IDS.has(value as ThemeId) ? (value as ThemeId) : DEFAULT_SETTINGS.theme;
}

function asCss(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function loadSettings(): DisplaySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    const sites: Partial<DisplaySettings["sites"]> = parsed.sites ?? {};
    const siteCss: Partial<DisplaySettings["siteCss"]> = parsed.siteCss ?? {};
    return {
      enabled: asBool(parsed.enabled, DEFAULT_SETTINGS.enabled),
      outlineOpen: asBool(parsed.outlineOpen, DEFAULT_SETTINGS.outlineOpen),
      collapseByDefault: asBool(parsed.collapseByDefault, DEFAULT_SETTINGS.collapseByDefault),
      normalizeLegacy: asBool(parsed.normalizeLegacy, DEFAULT_SETTINGS.normalizeLegacy),
      showUnknown: asBool(parsed.showUnknown, DEFAULT_SETTINGS.showUnknown),
      overlayEnabled: asBool(parsed.overlayEnabled, DEFAULT_SETTINGS.overlayEnabled),
      theme: asTheme(parsed.theme),
      sites: {
        grok: asBool(sites.grok, true),
        chatgpt: asBool(sites.chatgpt, true),
        claude: asBool(sites.claude, true),
        gemini: asBool(sites.gemini, true),
        deepseek: asBool(sites.deepseek, false),
        openwebui: asBool(sites.openwebui, false),
        librechat: asBool(sites.librechat, false),
        perplexity: asBool(sites.perplexity, false),
        mistral: asBool(sites.mistral, false),
        typingmind: asBool(sites.typingmind, false),
      },
      siteCss: {
        grok: asCss(siteCss.grok),
        chatgpt: asCss(siteCss.chatgpt),
        claude: asCss(siteCss.claude),
        gemini: asCss(siteCss.gemini),
        deepseek: asCss(siteCss.deepseek),
        openwebui: asCss(siteCss.openwebui),
        librechat: asCss(siteCss.librechat),
        perplexity: asCss(siteCss.perplexity),
        mistral: asCss(siteCss.mistral),
        typingmind: asCss(siteCss.typingmind),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DisplaySettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}

export function sanitizeCss(css: string): string {
  return css.replace(/\u0000/g, "").replace(/<\/style/gi, "").slice(0, 20000);
}
