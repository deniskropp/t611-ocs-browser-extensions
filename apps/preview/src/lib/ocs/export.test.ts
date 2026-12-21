import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MARKER } from "./canon.ts";
import { reconstruct, sectionText, toKickLang, toMarkdown, toPlain } from "./export.ts";
import { parseOcsMessage } from "./parser.ts";

const M = MARKER;

describe("structured export", () => {
  it("copies a section with its marker intact", () => {
    const parsed = parseOcsMessage(`${M}cmd/exec:Aurora\nrun the plan`);
    assert.equal(sectionText(parsed.sections[0]), `${M}cmd/exec:Aurora\nrun the plan`);
  });

  it("reconstructs a full message with U+2AFB markers", () => {
    const text = [`intro`, ``, `${M}data/obj:bundle`, `payload`, `${M}data/obj/item:alpha`, `child`].join("\n");
    const parsed = parseOcsMessage(text);
    const plain = toPlain(parsed);
    assert.equal(plain.includes(M), true);
    assert.equal(plain.includes("×"), false);
    assert.match(plain, /⫻data\/obj:bundle/);
    assert.match(plain, /⫻data\/obj\/item:alpha/);
    assert.equal(reconstruct(parsed).startsWith("intro"), true);
  });

  it("exports markdown headings that keep the section marker", () => {
    const parsed = parseOcsMessage(`${M}data/obj:bundle\npayload\n${M}data/obj/item:alpha\nchild`);
    const markdown = toMarkdown(parsed);
    assert.match(markdown, /^### ⫻data\/obj:bundle/m);
    assert.match(markdown, /^#### ⫻data\/obj\/item:alpha/m);
  });

  it("emits KickLang with U+2AFB headers and a preamble section", () => {
    const parsed = parseOcsMessage(`intro\n${M}plan/release:v1\nShip the reader.`);
    const emitted = toKickLang(parsed);
    assert.equal(emitted.startsWith("kicklang 1\n"), true);
    assert.match(emitted, /⫻context\/preamble/);
    assert.match(emitted, /⫻plan\/release:v1/);
    const roundTrip = parseOcsMessage(emitted.split("\n").slice(1).join("\n"));
    assert.equal(roundTrip.sections.some((section) => section.type === "plan" && section.scope === "release"), true);
  });

  it("rewrites legacy sigils to U+2AFB when normalisation is on", () => {
    const parsed = parseOcsMessage(`×display/header:legacy\nnote`, { normalizeLegacy: true });
    const plain = toPlain(parsed);
    assert.equal(plain.startsWith(`${M}display/header:legacy`), true);
    assert.equal(plain.includes("×"), false);
  });
});
