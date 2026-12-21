import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { contrastTable } from "./contrast.ts";

const stylesPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../../extensions/chrome/src/content/styles.css",
);

function relLum(hex: string): number {
  const raw = hex.replace("#", "");
  const channels = [0, 2, 4].map((index) => {
    const value = Number.parseInt(raw.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const lighter = Math.max(relLum(a), relLum(b));
  const darker = Math.min(relLum(a), relLum(b));
  return (lighter + 0.05) / (darker + 0.05);
}

const LIGHT_TOKENS = [
  "#1a7f37",
  "#9a6700",
  "#0969da",
  "#1b7c83",
  "#8250df",
  "#bf3989",
  "#0550ae",
  "#cf222e",
  "#bc4c00",
  "#656d76",
];

describe("light-host type contrast", () => {
  it("ships calibrated light accents that clear WCAG AA on white", () => {
    const css = fs.readFileSync(stylesPath, "utf8");
    assert.match(css, /html\[data-ocs-host="light"\]/);
    for (const color of LIGHT_TOKENS) {
      assert.equal(css.toLowerCase().includes(color), true, `missing light token ${color}`);
      const ratio = contrast(color, "#ffffff");
      assert.ok(ratio >= 4.5, `${color} contrast ${ratio.toFixed(2)} on #ffffff`);
      assert.ok(contrast(color, "#f7f7f8") >= 4.5, `${color} contrast on #f7f7f8`);
    }
  });

  it("exposes a light and dark host contrast table with no AA failures", () => {
    const rows = contrastTable();
    assert.ok(rows.some((row) => row.host === "light"));
    assert.ok(rows.some((row) => row.host === "dark"));
    assert.equal(rows.every((row) => row.pass), true);
  });
});
