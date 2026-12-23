import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { supportGroups, tools, toolsFor } from "@/lib/builtWith";

describe("built with", () => {
  it("puts every tool in a group shown on the page", () => {
    const shown = supportGroups.flatMap((group) => toolsFor(group.support));
    assert.equal(shown.length, tools.length);
  });

  it("has unique names and https links", () => {
    assert.equal(new Set(tools.map((tool) => tool.name)).size, tools.length);
    for (const tool of tools) assert.match(tool.url, /^https:\/\//, tool.name);
  });

  it("never lists a price", () => {
    for (const tool of tools) {
      assert.doesNotMatch(
        `${tool.use} ${tool.plan ?? ""}`,
        /[$€£]|\d+\s*(\/|per)\s*(mo|month|year)/i,
        tool.name
      );
    }
  });

  it("matches the README's Supported by section, group by group", () => {
    const readme = readFileSync("README.md", "utf8");
    const section = readme.slice(readme.indexOf("## Supported by"));
    const body = section.slice(0, section.indexOf("\n## ", 1));
    for (const group of supportGroups) {
      const start = body.indexOf(`**${group.title}**`);
      assert.ok(start >= 0, `README is missing the ${group.title} group`);
      const next = supportGroups
        .map((other) => body.indexOf(`**${other.title}**`))
        .filter((index) => index > start);
      const text = body.slice(start, next.length ? Math.min(...next) : undefined);
      for (const tool of toolsFor(group.support)) {
        // Match the tool as a link label or at the start of a list item, so a name inside
        // another tool's line (like Vercel in the domain line) doesn't count
        const listed = text.includes(`[${tool.name}](`) || text.includes(`\n- ${tool.name}`);
        assert.ok(listed, `README's ${group.title} list is missing ${tool.name}`);
      }
    }
  });
});
