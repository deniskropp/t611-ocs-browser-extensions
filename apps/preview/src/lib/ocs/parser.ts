import { CANON_VERSION, HEADER_RE, LEGACY_HEADER_RE, MARKER, isKnownType } from "./canon.ts";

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
  canon: typeof CANON_VERSION;
};

type OpenSection = ParsedHeader & {
  bodyLines: string[];
  lineStart: number;
  lineEnd: number;
};

export function parseHeaderLine(line: string): ParsedHeader | null {
  const match = line.match(HEADER_RE);
  if (!match) return null;
  const type = match[1].toLowerCase();
  return {
    type,
    scope: match[2] ?? "",
    value: (match[3] ?? "").trim(),
    header: line,
    known: isKnownType(type),
  };
}

export function sectionLabel(section: Pick<OcsSection, "type" | "scope" | "value">): string {
  let label = section.type;
  if (section.scope) label += `/${section.scope}`;
  if (section.value) label += `:${section.value}`;
  return label;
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
 * optional `/scope`, optional `:value`. No space is allowed after the marker.
 * Legacy sigils are ignored unless `normalizeLegacy` rewrites them first.
 */
export function parseOcsMessage(
  text: string,
  opts?: { normalizeLegacy?: boolean },
): ParseResult {
  const normalize = opts?.normalizeLegacy === true;
  let source = text ?? "";
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);
  const lines = source.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");

  const sections: OcsSection[] = [];
  const preambleLines: string[] = [];
  let current: OpenSection | null = null;
  let legacyIgnored = 0;
  let legacyNormalized = 0;
  let malformed = 0;

  const flush = (lineEnd: number) => {
    if (!current) return;
    current.lineEnd = Math.max(lineEnd, current.lineStart);
    sections.push(finish(current));
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const stored = lines[i].replace(/[ \t]+$/g, "");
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
    canon: CANON_VERSION,
  };
}
