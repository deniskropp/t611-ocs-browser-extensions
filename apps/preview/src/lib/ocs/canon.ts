/** t333 `canon/VERSION`. Notation rules are SPEC §2 and are unchanged in this draft. */
export const CANON_VERSION = "2.4.0-draft";

/** Exclusive section marker: U+2AFB. */
export const MARKER = "\u2AFB";

/**
 * Primary section types.
 * Vocabulary is the one actually used in t333 spaces and the t492 playbook.
 * Scopes (obj, tas, ptas, state, mode, lang, header, visual, …) are not types.
 * `x-t<digits>` is the canon extension namespace (SPEC §4).
 */
export const KNOWN_TYPES: ReadonlySet<string> = new Set([
  "data",
  "cmd",
  "logic",
  "flow",
  "plan",
  "display",
  "context",
  "protocol",
  "query",
  "end",
  "kicklang",
  "team",
  "layer",
  "rule",
  "spec",
  "tas",
]);

/** `×` (U+00D7) and `⨻` (U+2A3B) are not markers (SPEC §2, tools/lint.py). */
export const LEGACY_HEADER_RE = /^[\u00D7\u2A3B](?=[A-Za-z])/;

/**
 * `⫻type`, `⫻type/scope`, `⫻type:value`, `⫻type/scope:value`,
 * and multi-level scopes `⫻type/scope/sub:value` (Phase 3 / P-3).
 * No leading space. Each scope segment starts with a letter.
 */
export const HEADER_RE =
  /^\u2AFB([A-Za-z][\w-]*)(?:\/([A-Za-z][\w.-]*(?:\/[A-Za-z][\w.-]*)*))?(?::\s*(.*))?$/;

export function isKnownType(type: string | null | undefined): boolean {
  const t = String(type || "").toLowerCase();
  return KNOWN_TYPES.has(t) || /^x-t\d+$/.test(t);
}
