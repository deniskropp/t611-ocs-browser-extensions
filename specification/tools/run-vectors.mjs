#!/usr/bin/env node
/**
 * OCS Browser Display — conformance runner (spec 07).
 * Zero dependencies. Node >= 18.
 *
 *   node specification/tools/run-vectors.mjs [path/to/parser.js]
 *
 * Checks: C1 vectors (deep equality), invariants I-1..I-8, minimal schema
 * shape, and A-3 manifest/adapter host consistency when adapters.js exists.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const chrome = path.join(repo, "extensions/chrome");
const parserPath = path.resolve(process.argv[2] || path.join(chrome, "src/content/parser.js"));
const vectorsPath = path.join(repo, "specification/vectors/parser.vectors.json");

let failures = 0;
let checks = 0;
function check(name, fn) {
  checks += 1;
  try { fn(); }
  catch (err) { failures += 1; console.error(`FAIL ${name}\n  ${String(err.message).split("\n").join("\n  ")}`); }
}

function load(file, names) {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file });
  for (const n of names) if (!sandbox[n]) throw new Error(`${file} does not expose ${n}`);
  return sandbox;
}

const { ocsParser: P } = load(parserPath, ["ocsParser"]);
const suite = JSON.parse(fs.readFileSync(vectorsPath, "utf8"));
const plain = (v) => JSON.parse(JSON.stringify(v));

function lineCount(input) {
  let s = input == null ? "" : String(input);
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  return s.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").length;
}

function invariants(v, r) {
  const L = lineCount(v.input);
  const norm = !!v.options.normalizeLegacy;
  const s = r.sections;
  const asHeader = (line) => {
    const l = norm && /^[\u00D7\u2A3B](?=[A-Za-z])/.test(line) ? P.MARKER + line.slice(1) : line;
    return P.parseHeaderLine(l);
  };
  const sourceLines = (() => {
    let src = v.input == null ? "" : String(v.input);
    if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
    return src.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map((line) => line.replace(/[ \t]+$/g, ""));
  })();
  const fenced = typeof P.fencedLineFlags === "function" ? P.fencedLineFlags(v.input) : sourceLines.map(() => false);
  const headerOutsideFence = (line, index) => (fenced[index] ? null : asHeader(line));
  s.forEach((sec, i) => {
    assert.ok(1 <= sec.lineStart && sec.lineStart <= sec.lineEnd && sec.lineEnd <= L, `I-1 section ${i}: ${sec.lineStart}..${sec.lineEnd} of ${L}`);
    if (i + 1 < s.length) assert.equal(s[i + 1].lineStart, sec.lineEnd + 1, `I-2 section ${i}`);
    const h = P.parseHeaderLine(sec.header);
    assert.ok(h, `I-5 header does not reparse: ${sec.header}`);
    assert.deepEqual([h.type, h.scope, h.value], [sec.type, sec.scope, sec.value], `I-5 section ${i}`);
    for (let lineNo = sec.lineStart + 1; lineNo <= sec.lineEnd; lineNo++) {
      const line = sourceLines[lineNo - 1];
      assert.equal(headerOutsideFence(line, lineNo - 1), null, `I-6 header inside body: ${line}`);
    }
    assert.equal(sec.known, P.isKnownType(sec.type), `I-7 section ${i}`);
    assert.match(sec.type, /^[a-z][a-z0-9_-]*$/, `schema: type ${sec.type}`);
  });
  if (s.length) assert.equal(s[s.length - 1].lineEnd, L, "I-3");
  const preambleEnd = s.length ? s[0].lineStart - 1 : L;
  for (let lineNo = 1; lineNo <= preambleEnd; lineNo++) {
    const line = sourceLines[lineNo - 1];
    assert.equal(headerOutsideFence(line, lineNo - 1), null, `I-6 header inside preamble: ${line}`);
  }
  for (const k of ["legacyIgnored", "legacyNormalized", "malformed", "escapedMarker"]) assert.ok(Number.isInteger(r[k]) && r[k] >= 0, `I-8 ${k}`);
  if (!norm) assert.equal(r.legacyNormalized, 0, "I-8 legacyNormalized without option");
  else assert.equal(r.legacyIgnored, 0, "I-8 legacyIgnored with option");
}

check("canon version", () => assert.equal(P.CANON_VERSION, suite.canon));
check("marker is U+2AFB", () => assert.equal(P.MARKER, "\u2AFB"));
check("P-1 total on null/undefined", () => { P.parseOcsMessage(null); P.parseOcsMessage(undefined); });

for (const v of suite.vectors) {
  let result;
  check(`vector ${v.id}`, () => {
    result = plain(P.parseOcsMessage(v.input, v.options));
    assert.deepEqual(result, v.expected);
  });
  check(`invariants ${v.id}`, () => invariants(v, result || plain(P.parseOcsMessage(v.input, v.options))));
  check(`P-2 deterministic ${v.id}`, () => assert.deepEqual(plain(P.parseOcsMessage(v.input, v.options)), plain(P.parseOcsMessage(v.input, v.options))));
}

const adaptersPath = path.join(chrome, "src/content/adapters.js");
const manifestPath = path.join(chrome, "manifest.json");
if (fs.existsSync(adaptersPath) && fs.existsSync(manifestPath)) {
  check("A-3 manifest covers adapter hosts", () => {
    const { ocsAdapters } = load(adaptersPath, ["ocsAdapters"]);
    const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const matches = new Set(m.content_scripts.flatMap((c) => c.matches));
    const perms = new Set(m.host_permissions);
    const optional = new Set(m.optional_host_permissions || []);
    for (const a of ocsAdapters.ADAPTERS) {
      if (a.optional) {
        for (const origin of a.origins || []) {
          assert.ok(optional.has(origin), `optional_host_permissions lacks ${origin}`);
        }
        continue;
      }
      for (const h of a.hosts) {
        const p = `https://${h}/*`;
        assert.ok(matches.has(p), `content_scripts.matches lacks ${p}`);
        assert.ok(perms.has(p), `host_permissions lacks ${p}`);
      }
    }
    const hosts = ocsAdapters.ADAPTERS.filter((a) => !a.optional).flatMap((a) => a.hosts);
    for (const p of matches) {
      const h = p.replace(/^https:\/\/(\*\.)?/, "").replace(/\/\*$/, "");
      assert.ok(hosts.some((x) => h === x || h.endsWith("." + x)), `manifest host ${p} has no adapter`);
    }
  });
} else {
  console.log("skip A-3 (adapters.js not yet migrated into extensions/chrome)");
}

console.log(`${checks - failures}/${checks} checks passed · ${suite.vectors.length} vectors · parser ${path.relative(repo, parserPath)}`);
process.exit(failures ? 1 : 0);
