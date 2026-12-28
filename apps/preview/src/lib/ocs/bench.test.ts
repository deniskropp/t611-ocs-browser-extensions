import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MARKER } from "./canon.ts";
import { nestSections, parseOcsMessage } from "./parser.ts";

function message(sections: number): string {
  const lines = ["bench"];
  for (let i = 0; i < sections; i++) {
    lines.push(`${MARKER}data/item${i}:n${i}`, `body ${i}`);
  }
  return lines.join("\n");
}

describe("D-17 parse budget", () => {
  it("parses 50 messages of 20 sections under 16 ms", () => {
    const texts = Array.from({ length: 50 }, () => message(20));
    for (const text of texts) {
      nestSections(parseOcsMessage(text).sections);
    }
    const start = performance.now();
    for (const text of texts) {
      const parsed = parseOcsMessage(text);
      nestSections(parsed.sections);
    }
    const elapsed = performance.now() - start;
    assert.equal(texts.length, 50);
    assert.ok(elapsed < 16, `D-17 parse budget missed: ${elapsed.toFixed(2)} ms`);
  });
});
