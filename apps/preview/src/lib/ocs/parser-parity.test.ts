import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isKnownType } from "./canon.ts";
import { FIXTURES } from "./fixtures.ts";
import { parseHeaderLine, parseOcsMessage } from "./parser.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const extensionParser = path.resolve(here, "../../../../../extensions/chrome/src/content/parser.js");
const vectorsPath = path.resolve(here, "../../../../../specification/vectors/parser.vectors.json");

type VectorFile = {
  vectors: Array<{
    id: string;
    input: string;
    options: { normalizeLegacy?: boolean };
    expected: unknown;
  }>;
};

function loadExtensionParser() {
  const code = fs.readFileSync(extensionParser, "utf8");
  const sandbox: {
    ocsParser?: {
      parseOcsMessage: typeof parseOcsMessage;
      parseHeaderLine: typeof parseHeaderLine;
      isKnownType: typeof isKnownType;
    };
  } = {};
  vm.runInContext(code, vm.createContext(sandbox));
  assert.ok(sandbox.ocsParser);
  return sandbox.ocsParser;
}

describe("extension parser parity", () => {
  it("matches the workbench parser on every fixture", () => {
    const parser = loadExtensionParser();
    for (const fixture of FIXTURES) {
      for (const normalizeLegacy of [false, true]) {
        const expected = parseOcsMessage(fixture.text, { normalizeLegacy });
        const actual = parser.parseOcsMessage(fixture.text, { normalizeLegacy });
        assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)), `${fixture.id} normalize=${normalizeLegacy}`);
      }
    }
  });

  it("matches every golden vector in parser.vectors.json", () => {
    const suite = JSON.parse(fs.readFileSync(vectorsPath, "utf8")) as VectorFile;
    assert.ok(suite.vectors.length >= 20, "expected the full golden vector suite");
    const parser = loadExtensionParser();
    for (const vector of suite.vectors) {
      const fromTs = parseOcsMessage(vector.input, vector.options);
      const fromJs = parser.parseOcsMessage(vector.input, vector.options);
      assert.deepEqual(JSON.parse(JSON.stringify(fromTs)), vector.expected, `parser.ts ${vector.id}`);
      assert.deepEqual(JSON.parse(JSON.stringify(fromJs)), vector.expected, `parser.js ${vector.id}`);
    }
  });

  it("keeps parseHeaderLine and isKnownType total on nullish input", () => {
    const parser = loadExtensionParser();
    for (const value of [null, undefined]) {
      assert.equal(parseHeaderLine(value), null);
      assert.equal(parser.parseHeaderLine(value), null);
      assert.equal(isKnownType(value), false);
      assert.equal(parser.isKnownType(value), false);
    }
  });
});
