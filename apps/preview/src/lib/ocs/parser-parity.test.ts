import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIXTURES } from "./fixtures.ts";
import { parseOcsMessage } from "./parser.ts";

const extensionParser = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../../extensions/chrome/src/content/parser.js",
);

describe("extension parser parity", () => {
  it("matches the workbench parser on every fixture", () => {
    const code = fs.readFileSync(extensionParser, "utf8");
    const sandbox: { ocsParser?: { parseOcsMessage: typeof parseOcsMessage } } = {};
    vm.runInContext(code, vm.createContext(sandbox));
    assert.ok(sandbox.ocsParser);
    for (const fixture of FIXTURES) {
      for (const normalizeLegacy of [false, true]) {
        const expected = parseOcsMessage(fixture.text, { normalizeLegacy });
        const actual = sandbox.ocsParser.parseOcsMessage(fixture.text, { normalizeLegacy });
        assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)), `${fixture.id} normalize=${normalizeLegacy}`);
      }
    }
  });
});
