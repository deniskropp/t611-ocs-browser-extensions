import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MARKER } from "./canon.ts";
import { FIXTURES } from "./fixtures.ts";
import { parseOcsMessage, sectionLabel } from "./parser.ts";

const M = MARKER;
const TIMES = "\u00D7";

describe("parseOcsMessage", () => {
  it("extracts type, scope, value, and body", () => {
    const parsed = parseOcsMessage(
      [`intro line`, ``, `${M}cmd/exec:Aurora`, `run the plan`, `${M}kicklang:header`, `done`].join("\n"),
    );
    assert.equal(parsed.canon, "2.4.0-draft");
    assert.equal(parsed.preamble, "intro line");
    assert.equal(parsed.sections.length, 2);
    assert.equal(parsed.sections[0].type, "cmd");
    assert.equal(parsed.sections[0].scope, "exec");
    assert.equal(parsed.sections[0].value, "Aurora");
    assert.equal(parsed.sections[0].known, true);
    assert.equal(parsed.sections[0].body, "run the plan");
    assert.equal(parsed.sections[0].lineStart, 3);
    assert.equal(parsed.sections[0].lineEnd, 4);
    assert.equal(sectionLabel(parsed.sections[1]), "kicklang:header");
    assert.equal(parsed.sections[1].scope, "");
    assert.equal(parsed.sections[1].body, "done");
  });

  it("treats scopes as scopes, not types, and accepts x-t namespaces", () => {
    const parsed = parseOcsMessage(`${M}data/obj:item\n${M}x-t484/display:panel\n${M}banana/split:nope`);
    assert.equal(parsed.sections[0].type, "data");
    assert.equal(parsed.sections[0].scope, "obj");
    assert.equal(parsed.sections[1].known, true);
    assert.equal(parsed.sections[1].type, "x-t484");
    assert.equal(parsed.sections[2].known, false);
    assert.equal(parsed.sections[2].type, "banana");
  });

  it("rejects a leading space, a space after the marker, and prose crosses", () => {
    const parsed = parseOcsMessage(
      [`  ${M}data/obj:nope`, `${M} wrong`, `5 ${TIMES} 3`, `${M}data/spec:yes`, `body`].join("\n"),
    );
    assert.equal(parsed.sections.length, 1);
    assert.equal(parsed.sections[0].value, "yes");
    assert.equal(parsed.malformed, 1);
    assert.equal(parsed.legacyIgnored, 0);
    assert.match(parsed.preamble, /wrong/);
    assert.match(parsed.preamble, /5/);
  });

  it("ignores legacy sigils unless normalisation is on", () => {
    const text = [`${TIMES}display/header:legacy`, `note`, `${M}data/obj:kept`, `ok`].join("\n");
    const strict = parseOcsMessage(text);
    assert.equal(strict.legacyIgnored, 1);
    assert.equal(strict.sections.length, 1);
    assert.equal(strict.sections[0].type, "data");
    assert.match(strict.preamble, /\u00D7display/);

    const loose = parseOcsMessage(text, { normalizeLegacy: true });
    assert.equal(loose.legacyIgnored, 0);
    assert.equal(loose.legacyNormalized, 1);
    assert.equal(loose.sections.length, 2);
    assert.equal(loose.sections[0].type, "display");
    assert.equal(loose.sections[0].header.startsWith(M), true);
  });

  it("keeps an empty body between consecutive headers", () => {
    const parsed = parseOcsMessage(`${M}flow\n${M}end/flow:stop`);
    assert.equal(parsed.sections[0].body, "");
    assert.equal(parsed.sections[0].lineStart, 1);
    assert.equal(parsed.sections[0].lineEnd, 1);
    assert.equal(parsed.sections[1].lineStart, 2);
  });

  it("parses the shipped fixtures without throwing", () => {
    for (const fixture of FIXTURES) {
      const parsed = parseOcsMessage(fixture.text);
      assert.ok(parsed.sections.length > 0, fixture.id);
    }
    const legacy = parseOcsMessage(FIXTURES[1].text);
    assert.equal(legacy.legacyIgnored, 2);
    assert.equal(legacy.sections.some((section) => section.type === "display"), false);
    assert.equal(legacy.malformed, 1);
  });
});
