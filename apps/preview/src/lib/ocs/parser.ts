import {
  CANON_VERSION,
  SPEC_VERSION,
  ESCAPED_MARKER_RE,
  HEADER_RE,
  LEGACY_HEADER_RE,
  MARKER,
  fenceClose,
  fenceOpen,
  fencedLineFlags,
  isKnownType,
  normalisedLines,
  type Fence,
} from "./canon.ts";

export { fencedLineFlags };

export type OcsSection = {
  type: string;
  scope: string;
  value: string;
  header: string;
  body: string;
  lineStart: number;
  lineEnd: number;
  known: boolean;
};

export type ParsedHeader = {
  type: string;
  scope: string;
  value: string;
  header: string;
  known: boolean;
};

export type ParseResult = {
  preamble: string;
  sections: OcsSection[];
  legacyIgnored: number;
  legacyNormalized: number;
  malformed: number;
  escapedMarker: number;
  canon: typeof CANON_VERSION;
};

export type NestInfo = {
  index: number;
  parent: number;
  depth: number;
  scopeDepth: number;
};

type OpenSection = ParsedHeader & {
  bodyLines: string[];
  lineStart: number;
  lineEnd: number;
};

export function parseHeaderLine(line: string | null | undefined): ParsedHeader | null {
  const source = String(line);
  const match = source.match(HEADER_RE);
  if (!match) return null;
  const type = match[1].toLowerCase();
  return {
    type,
    scope: match[2] ?? "",
    value: (match[3] ?? "").trim(),
    header: source,
    known: isKnownType(type),
  };
}

export function sectionLabel(section: Pick<OcsSection, "type" | "scope" | "value">): string {
  let label = section.type;
  if (section.scope) label += `/${section.scope}`;
  if (section.value) label += `:${section.value}`;
  return label;
}

export function scopeDepth(scope: string): number {
  if (!scope) return 0;
  return scope.split("/").length;
}

export function isScopeAncestor(
  parent: Pick<OcsSection, "type" | "scope">,
  child: Pick<OcsSection, "type" | "scope">,
): boolean {
  if (parent.type !== child.type) return false;
  if (!child.scope) return false;
  if (!parent.scope) return true;
  return child.scope.startsWith(`${parent.scope}/`);
}

export function parentIndex(sections: readonly Pick<OcsSection, "type" | "scope">[], index: number): number {
  const child = sections[index];
  if (!child) return -1;
  for (let j = index - 1; j >= 0; j--) {
    if (isScopeAncestor(sections[j], child)) return j;
  }
  return -1;
}

export function nestSections(sections: readonly Pick<OcsSection, "type" | "scope">[]): NestInfo[] {
  return sections.map((section, index) => {
    const parent = parentIndex(sections, index);
    let depth = 0;
    let walk = parent;
    while (walk >= 0) {
      depth += 1;
      walk = parentIndex(sections, walk);
    }
    return {
      index,
      parent,
      depth,
      scopeDepth: scopeDepth(section.scope),
    };
  });
}

export function descendantIndexes(
  sections: readonly Pick<OcsSection, "type" | "scope">[],
  index: number,
): number[] {
  const nest = nestSections(sections);
  const out: number[] = [];
  for (let i = index + 1; i < nest.length; i++) {
    let walk = nest[i].parent;
    while (walk >= 0) {
      if (walk === index) {
        out.push(i);
        break;
      }
      walk = nest[walk].parent;
    }
  }
  return out;
}

function finish(section: OpenSection): OcsSection {
  return {
    type: section.type,
    scope: section.scope,
    value: section.value,
    header: section.header,
    body: section.bodyLines.join("\n").replace(/\n+$/g, ""),
    lineStart: section.lineStart,
    lineEnd: section.lineEnd,
    known: section.known,
  };
}

/**
 * Split a message into preamble + sections.
 * A header is a full line whose first character is U+2AFB, then a type ident,
 * optional `/`-joined scope path, optional `:value`. No space is allowed after the marker.
 * Legacy sigils are ignored unless `normalizeLegacy` rewrites them first.
 * Lines inside CommonMark fences are never headers (P-1).
 * Sections stay flat; nesting is derived from scope paths.
 */
export function parseOcsMessage(
  text: string | null | undefined,
  opts?: { normalizeLegacy?: boolean },
): ParseResult {
  const normalize = opts?.normalizeLegacy === true;
  const lines = normalisedLines(text);

  const sections: OcsSection[] = [];
  const preambleLines: string[] = [];
  let current: OpenSection | null = null;
  let legacyIgnored = 0;
  let legacyNormalized = 0;
  let malformed = 0;
  let escapedMarker = 0;
  let fence: Fence | null = null;

  const flush = (lineEnd: number) => {
    if (!current) return;
    current.lineEnd = Math.max(lineEnd, current.lineStart);
    sections.push(finish(current));
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const stored = lines[i];
    if (ESCAPED_MARKER_RE.test(stored)) escapedMarker += 1;

    if (fence) {
      if (fenceClose(stored, fence)) fence = null;
      if (current) current.bodyLines.push(stored);
      else preambleLines.push(stored);
      continue;
    }
    const opened = fenceOpen(stored);
    if (opened) {
      fence = opened;
      if (current) current.bodyLines.push(stored);
      else preambleLines.push(stored);
      continue;
    }

    let candidate = stored;
    if (LEGACY_HEADER_RE.test(candidate)) {
      if (normalize) {
        candidate = MARKER + candidate.slice(1);
        legacyNormalized += 1;
      } else {
        legacyIgnored += 1;
        if (current) current.bodyLines.push(stored);
        else preambleLines.push(stored);
        continue;
      }
    }

    if (candidate.startsWith(MARKER)) {
      const header = parseHeaderLine(candidate);
      if (!header) {
        malformed += 1;
        if (current) current.bodyLines.push(stored);
        else preambleLines.push(stored);
        continue;
      }
      flush(i);
      current = { ...header, bodyLines: [], lineStart: i + 1, lineEnd: i + 1 };
      continue;
    }

    if (current) current.bodyLines.push(stored);
    else preambleLines.push(stored);
  }

  flush(lines.length);

  return {
    preamble: preambleLines.join("\n").replace(/\n+$/g, ""),
    sections,
    legacyIgnored,
    legacyNormalized,
    malformed,
    escapedMarker,
    canon: CANON_VERSION,
  };
}

function specMajor(version: string): number | null {
  const match = String(version || "").match(/^(\d+)/);
  return match ? Number(match[1]) : null;
}

export type DisplayDirectives = {
  foldTypes: string[];
  version: string;
  versionMismatch: boolean;
};

export function readDisplayDirectives(parsed: Pick<ParseResult, "sections"> | null | undefined): DisplayDirectives {
  const foldTypes: string[] = [];
  const seen = new Set<string>();
  let version = "";
  for (const section of parsed?.sections ?? []) {
    if (section.type !== "x-t611") continue;
    if (section.scope === "fold") {
      for (const part of String(section.value || "").split(",")) {
        const type = part.trim().toLowerCase();
        if (!type || seen.has(type)) continue;
        seen.add(type);
        foldTypes.push(type);
      }
    }
    if (section.scope === "version" && !version) {
      version = String(section.value || "").trim();
    }
  }
  const producerMajor = specMajor(version);
  const localMajor = specMajor(SPEC_VERSION);
  return {
    foldTypes,
    version,
    versionMismatch: producerMajor != null && localMajor != null && producerMajor !== localMajor,
  };
}
