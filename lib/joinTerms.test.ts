import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { joinTerms } from "@/lib/joinTerms";

describe("joinTerms", () => {
  it("tells new members about the site, the MCP server, LinkedIn tagging and the newsletter", () => {
    const text = joinTerms.map((term) => `${term.title} ${term.body}`).join(" ");
    assert.match(text, /latina\.dev/);
    assert.match(text, /MCP server/);
    assert.match(text, /LinkedIn page/);
    assert.match(text, /tag/);
    assert.match(text, /newsletter/);
    assert.match(text, /[Uu]nsubscribe/);
    assert.doesNotMatch(text, /Latinx/);
  });
});
