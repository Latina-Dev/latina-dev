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
        // A tool counts only where its own entry starts: a list item ("- [Name](" or "- Name")
        // or an item in the inline free list ("[Name](" at the line start or after " · ").
        // A link inside another entry, like Vercel in the domain line, doesn't count.
        const listed = [
          `\n- [${tool.name}](`,
          `\n- ${tool.name}`,
          `\n[${tool.name}](`,
          ` · [${tool.name}](`,
        ].some((entry) => text.includes(entry));
        assert.ok(listed, `README's ${group.title} list is missing ${tool.name}`);
      }
    }
  });
});
