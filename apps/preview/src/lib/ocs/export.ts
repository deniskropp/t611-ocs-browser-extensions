import type { OcsSection, ParseResult } from "./parser.ts";
import { scopeDepth } from "./parser.ts";

export function sectionText(section: Pick<OcsSection, "header" | "body">): string {
  return section.body ? `${section.header}\n${section.body}` : section.header;
}

export function reconstruct(parsed: Pick<ParseResult, "preamble" | "sections">): string {
  const parts: string[] = [];
  if (parsed.preamble) parts.push(parsed.preamble);
  for (const section of parsed.sections) parts.push(sectionText(section));
  return parts.join("\n");
}

export function toPlain(parsed: Pick<ParseResult, "preamble" | "sections">): string {
  return reconstruct(parsed);
}

export function toKickLang(parsed: Pick<ParseResult, "preamble" | "sections">): string {
  const blocks = ["kicklang 1"];
  if (parsed.preamble) {
    blocks.push("⫻context/preamble");
    blocks.push(parsed.preamble);
  }
  for (const section of parsed.sections) blocks.push(sectionText(section));
  return blocks.join("\n");
}

export function toMarkdown(parsed: Pick<ParseResult, "preamble" | "sections">): string {
  const blocks: string[] = [];
  if (parsed.preamble) blocks.push(parsed.preamble);
  for (const section of parsed.sections) {
    const depth = Math.min(6, 2 + scopeDepth(section.scope));
    blocks.push(`${"#".repeat(depth)} ${section.header}`);
    if (section.body) blocks.push(section.body);
  }
  return blocks.join("\n\n");
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  if (!ok) throw new Error("copy failed");
}

export function download(filename: string, text: string, mime = "text/plain;charset=utf-8"): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function stamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}
