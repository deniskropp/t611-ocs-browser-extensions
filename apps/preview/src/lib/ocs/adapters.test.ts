import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { siteIdFromHost } from "./adapters.ts";

describe("siteIdFromHost", () => {
  it("matches the four chat hosts, including grok subdomains", () => {
    assert.equal(siteIdFromHost("grok.com"), "grok");
    assert.equal(siteIdFromHost("x.grok.com"), "grok");
    assert.equal(siteIdFromHost("grok.x.ai"), "grok");
    assert.equal(siteIdFromHost("chatgpt.com"), "chatgpt");
    assert.equal(siteIdFromHost("claude.ai"), "claude");
    assert.equal(siteIdFromHost("gemini.google.com"), "gemini");
  });

  it("does not treat lookalike hosts as a match", () => {
    assert.equal(siteIdFromHost("notchatgpt.com"), null);
    assert.equal(siteIdFromHost("grok.com.evil.test"), null);
    assert.equal(siteIdFromHost("example.com"), null);
  });
});
