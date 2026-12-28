/** t333 `canon/VERSION`. Notation rules are SPEC §2 and are unchanged in this draft. */
export const CANON_VERSION = "2.4.0-draft";

/** Browser display spec. Independent of the t333 canon version. */
export const SPEC_VERSION = "1.1.0-draft";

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

/** Literal `\u2afb` / `\u2AFB` at line start (G-3, P-4). */
export const ESCAPED_MARKER_RE = /^\\u2afb/i;

const FENCE_OPEN_RE = /^( {0,3})(`{3,}|~{3,})(.*)$/;

export type Fence = { ch: string; len: number };

export function fenceOpen(line: string): Fence | null {
  const match = String(line).match(FENCE_OPEN_RE);
  if (!match) return null;
  const ticks = match[2];
  const info = match[3] ?? "";
  if (ticks[0] === "`" && info.includes("`")) return null;
  return { ch: ticks[0], len: ticks.length };
}

export function fenceClose(line: string, fence: Fence | null): boolean {
  if (!fence) return false;
  const match = String(line).match(/^( {0,3})(`{3,}|~{3,})[ \t]*$/);
  if (!match) return false;
  return match[2][0] === fence.ch && match[2].length >= fence.len;
}

export function normalisedLines(text: string | null | undefined): string[] {
  let source = text == null ? "" : String(text);
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);
  return source.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map((line) => line.replace(/[ \t]+$/g, ""));
}

export function fencedLineFlags(text: string | null | undefined): boolean[] {
  const lines = normalisedLines(text);
  const flags: boolean[] = [];
  let fence: Fence | null = null;
  for (const line of lines) {
    if (fence) {
      flags.push(true);
      if (fenceClose(line, fence)) fence = null;
      continue;
    }
    const opened = fenceOpen(line);
    if (opened) {
      fence = opened;
      flags.push(true);
      continue;
    }
    flags.push(false);
  }
  return flags;
}

export function isKnownType(type: string | null | undefined): boolean {
  const t = String(type || "").toLowerCase();
  return KNOWN_TYPES.has(t) || /^x-t\d+$/.test(t);
}
