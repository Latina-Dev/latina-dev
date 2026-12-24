import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readMemberFiles } from "@/lib/getMembers";
import { MemberFrontmatter } from "@/lib/memberSchema";
import { bioMarkdown, membersMarkdown, plain } from "@/lib/membersMarkdown";
import { pageMetadata } from "@/lib/pageMetadata";

const member = (slug: string, data: Partial<MemberFrontmatter>, content = "") => ({
  slug,
  data: {
    name: "Ana Example",
    added: "2024-01-02",
    level: "Individual Contributor",
    linkedin: "ana-example",
    ...data,
  } as MemberFrontmatter,
  content,
});

describe("membersMarkdown", () => {
  it("has a section for every member in data/members", () => {
    const files = readMemberFiles();
    const markdown = membersMarkdown(files);
    for (const { slug, data } of files) {
      assert.ok(markdown.includes(`## ${plain(data.name)}\n`), `missing ${data.name}`);
      assert.ok(markdown.includes(`(https://latina.dev/members/${slug})`), `missing ${slug}`);
    }
    assert.match(markdown, new RegExp(`^# .+\\n\\n${files.length} members \\(`));
  });

  it("lists the member's facts and links, and keeps optional fields out when unset", () => {
    const markdown = membersMarkdown([
      member(
        "ana-example",
        {
          affiliation: "Staff Engineer at Acme",
          countries: ["Peru", "Mexico"],
          openTo: ["Mentoring"],
          github: "anaexample",
        },
        "Ana builds things.\n\n## Talks\n\nLots of them."
      ),
      member("bea-example", { name: "Bea Example", level: "Student", linkedin: "bea" }),
    ]);

    assert.ok(markdown.includes("1 Student, 1 IC"));
    assert.ok(markdown.includes("- Affiliation: Staff Engineer at Acme"));
    assert.ok(markdown.includes("- Countries of heritage: Peru, Mexico"));
    assert.ok(markdown.includes("- Open to: Mentoring"));
    assert.ok(markdown.includes("[GitHub](https://github.com/anaexample)"));
    assert.ok(markdown.includes("[LinkedIn](https://www.linkedin.com/in/bea)"));
    // A heading inside a bio must not start a new member section
    assert.ok(markdown.includes("**Talks**"));
    assert.ok(!markdown.includes("## Talks"));
    // Bea set no optional fields
    const bea = markdown.slice(markdown.indexOf("## Bea Example"));
    assert.ok(!bea.includes("Affiliation"));
    assert.ok(!bea.includes("GitHub"));
  });
});

describe("membersMarkdown escaping", () => {
  it("keeps URLs with parentheses whole and escapes Markdown in plain fields", () => {
    const markdown = membersMarkdown([
      member("ana-example", {
        name: "Ana *Example*",
        affiliation: "Lead [Platform]",
        website: "https://en.wikipedia.org/wiki/Ana_(engineer)",
      }),
    ]);
    assert.ok(markdown.includes("## Ana \\*Example\\*\n"));
    assert.ok(markdown.includes("- Affiliation: Lead \\[Platform\\]"));
    assert.ok(markdown.includes("[Website](<https://en.wikipedia.org/wiki/Ana_(engineer)>)"));
  });
});

describe("bioMarkdown", () => {
  it("turns indented ATX and Setext headings into bold text", () => {
    assert.equal(bioMarkdown("   ### Talks ###\n\nMany."), "**Talks**\n\nMany.");
    assert.equal(bioMarkdown("Intro\n\nTalks\n-----\n\nMany."), "Intro\n\n**Talks**\n\nMany.");
    assert.equal(bioMarkdown("Projects\n===\nOne."), "**Projects**\nOne.");
  });

  it("keeps thematic breaks, list items and code fences as they are", () => {
    assert.equal(bioMarkdown("One.\n\n---\n\nTwo."), "One.\n\n---\n\nTwo.");
    assert.equal(bioMarkdown("- item\n---"), "- item\n---");
    const code = "```sh\n# not a heading\nTitle\n---\n```";
    assert.equal(bioMarkdown(code), code);
  });
});

describe("pageMetadata markdownPath", () => {
  it("advertises the Markdown twin as a text/markdown alternate", () => {
    const metadata = pageMetadata({
      title: "Members",
      description: "Browse members.",
      path: "/members",
      markdownPath: "/members.md",
    });
    assert.deepEqual(metadata.alternates, {
      canonical: "/members",
      types: { "text/markdown": "/members.md" },
    });
  });
});
