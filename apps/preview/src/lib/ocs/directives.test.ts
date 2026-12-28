import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MARKER } from "./canon.ts";
import { parseOcsMessage, readDisplayDirectives } from "./parser.ts";

const M = MARKER;

describe("readDisplayDirectives", () => {
  it("collects fold types and ignores a matching MAJOR version", () => {
    const parsed = parseOcsMessage(
      [`${M}x-t611/fold:data, cmd`, "hint", `${M}x-t611/version:1.1.0`, "spec", `${M}data/obj:x`, "body"].join("\n"),
    );
    const directives = readDisplayDirectives(parsed);
    assert.deepEqual(directives.foldTypes, ["data", "cmd"]);
    assert.equal(directives.version, "1.1.0");
    assert.equal(directives.versionMismatch, false);
  });

  it("warns when the producer MAJOR differs", () => {
    const parsed = parseOcsMessage(`${M}x-t611/version:2.0.0\nnext`);
    const directives = readDisplayDirectives(parsed);
    assert.equal(directives.versionMismatch, true);
  });
});
