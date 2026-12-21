import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MARKER } from "./canon.ts";
import { FIXTURES } from "./fixtures.ts";
import { isKnownType } from "./canon.ts";
import { descendantIndexes, nestSections, parseHeaderLine, parseOcsMessage, sectionLabel } from "./parser.ts";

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
    const legacyFixture = FIXTURES.find((fixture) => fixture.id === "legacy");
    assert.ok(legacyFixture);
    const legacy = parseOcsMessage(legacyFixture.text);
    const nestedFixture = FIXTURES.find((fixture) => fixture.id === "nested");
    assert.ok(nestedFixture);
    const nested = parseOcsMessage(nestedFixture.text);
    assert.equal(nested.malformed, 0);
    assert.equal(nested.sections.some((section) => section.scope === "obj/item/field"), true);
    assert.equal(legacy.legacyIgnored, 2);
    assert.equal(legacy.sections.some((section) => section.type === "display"), false);
    assert.equal(legacy.malformed, 1);
  });

  it("accepts multi-level scopes and keeps the joined path", () => {
    const parsed = parseOcsMessage(`${M}data/obj/item:alpha\nbody\n${M}data/obj/item/field:name`);
    assert.equal(parsed.malformed, 0);
    assert.equal(parsed.sections[0].scope, "obj/item");
    assert.equal(parsed.sections[1].scope, "obj/item/field");
    assert.equal(sectionLabel(parsed.sections[0]), "data/obj/item:alpha");
    assert.equal(parseHeaderLine(`${M}data/obj/`), null);
    assert.equal(parseHeaderLine(`${M}data/obj/9x`), null);
  });

  it("derives nest depth from same-type scope prefixes", () => {
    const parsed = parseOcsMessage(
      [`${M}data/obj`, `${M}data/obj/item`, `${M}data/obj/item/field`, `${M}data/other`, `${M}cmd/exec`].join("\n"),
    );
    const nest = nestSections(parsed.sections);
    assert.deepEqual(nest.map((item) => item.depth), [0, 1, 2, 0, 0]);
    assert.deepEqual(descendantIndexes(parsed.sections, 0), [1, 2]);
    assert.deepEqual(descendantIndexes(parsed.sections, 1), [2]);
  });

  it("keeps marker lines inside fences as prose and counts escaped markers", () => {
    const fenced = parseOcsMessage(["```", `${M}data:in-fence`, "```", `${M}cmd:shown`, "ok"].join("\n"));
    assert.equal(fenced.sections.length, 1);
    assert.equal(fenced.sections[0].type, "cmd");
    assert.match(fenced.preamble, /in-fence/);
    const escaped = parseOcsMessage(["\\u2afbdata:quoted", `${M}data:real`, "body"].join("\n"));
    assert.equal(escaped.escapedMarker, 1);
    assert.equal(escaped.sections.length, 1);
    assert.equal(escaped.sections[0].value, "real");
  });

  it("is total on null and undefined inputs", () => {
    assert.equal(parseHeaderLine(null), null);
    assert.equal(parseHeaderLine(undefined), null);
    assert.equal(isKnownType(null), false);
    assert.equal(isKnownType(undefined), false);
    const empty = parseOcsMessage(null);
    assert.equal(empty.preamble, "");
    assert.equal(empty.sections.length, 0);
    assert.equal(parseOcsMessage(undefined).sections.length, 0);
  });
});

