import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { parseHTML } from "linkedom";
import { ADAPTERS, adapterById, findMessageRoots } from "./adapters.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.resolve(here, "../../../fixtures/hosts");
const extensionAdapters = path.resolve(here, "../../../../../extensions/chrome/src/content/adapters.js");

function loadFixture(name: string) {
  const html = fs.readFileSync(path.join(fixtures, name), "utf8");
  return parseHTML(html).document;
}

function loadExtensionAdapters() {
  const code = fs.readFileSync(extensionAdapters, "utf8");
  const sandbox: { ocsAdapters?: { ADAPTERS: typeof ADAPTERS } } = {};
  vm.runInContext(code, vm.createContext(sandbox));
  assert.ok(sandbox.ocsAdapters);
  return sandbox.ocsAdapters;
}

describe("host-selector probe", () => {
  it("finds the current Grok assistant container by the primary selector", () => {
    const document = loadFixture("grok.html");
    const adapter = adapterById("grok");
    const primary = document.querySelectorAll(adapter.selectors[0]);
    assert.equal(primary.length, 1);
    const hits = findMessageRoots(document, adapter);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].selector, adapter.selectors[0]);
  });

  it("finds the current ChatGPT assistant container by the primary selector", () => {
    const document = loadFixture("chatgpt.html");
    const adapter = adapterById("chatgpt");
    const primary = document.querySelectorAll(adapter.selectors[0]);
    assert.equal(primary.length, 1);
    const hits = findMessageRoots(document, adapter);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].selector, adapter.selectors[0]);
  });

  it("fails the Grok probe when the saved host DOM drops the primary selector", () => {
    const document = loadFixture("grok-drift.html");
    const adapter = adapterById("grok");
    assert.equal(document.querySelectorAll(adapter.selectors[0]).length, 0);
    assert.equal(findMessageRoots(document, adapter).length, 0);
  });

  it("fails the ChatGPT probe when the saved host DOM drops the primary selector", () => {
    const document = loadFixture("chatgpt-drift.html");
    const adapter = adapterById("chatgpt");
    assert.equal(document.querySelectorAll(adapter.selectors[0]).length, 0);
    assert.equal(findMessageRoots(document, adapter).length, 0);
  });
});

describe("adapter parity", () => {
  it("keeps chrome adapters.js aligned with the preview table", () => {
    const fromJs = loadExtensionAdapters();
    const chromeTable = JSON.parse(JSON.stringify(fromJs.ADAPTERS.map((adapter) => ({
      id: adapter.id,
      hosts: adapter.hosts,
      selectors: adapter.selectors,
    }))));
    const previewTable = ADAPTERS.map((adapter) => ({
      id: adapter.id,
      hosts: [...adapter.hosts],
      selectors: [...adapter.selectors],
    }));
    assert.deepEqual(chromeTable, previewTable);
  });
});
