import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { probeAttributes, siteIdFromHost } from "./adapters.ts";

describe("siteIdFromHost", () => {
  it("matches the four chat hosts, including grok subdomains", () => {
    assert.equal(siteIdFromHost("grok.com"), "grok");
    assert.equal(siteIdFromHost("x.grok.com"), "grok");
    assert.equal(siteIdFromHost("grok.x.ai"), "grok");
    assert.equal(siteIdFromHost("chatgpt.com"), "chatgpt");
    assert.equal(siteIdFromHost("claude.ai"), "claude");
    assert.equal(siteIdFromHost("gemini.google.com"), "gemini");
    assert.equal(siteIdFromHost("chat.deepseek.com"), "deepseek");
    assert.equal(siteIdFromHost("localhost"), "openwebui");
  });

  it("does not treat lookalike hosts as a match", () => {
    assert.equal(siteIdFromHost("notchatgpt.com"), null);
    assert.equal(siteIdFromHost("grok.com.evil.test"), null);
    assert.equal(siteIdFromHost("example.com"), null);
  });
});

describe("probeAttributes", () => {
  it("stamps Gemini with no fallback author-role so the workbench can use message-content", () => {
    assert.deepEqual(probeAttributes("gemini"), {});
    assert.equal(probeAttributes("grok")["data-testid"], "assistant-message");
  });
});
