import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildMemberWelcome,
  membersToWelcome,
  memberWelcomeDraftIssue,
  welcomedSlugs,
  welcomeMarker,
} from "@/lib/memberWelcome";
import { pastSpotlights, SpotlightMember } from "@/lib/weeklySpotlight";

const ana: SpotlightMember = {
  name: "Ana López",
  slug: "ana-lopez",
  added: "2026-12-14",
  level: "Individual Contributor",
  linkedin: "ana-lopez",
  affiliation: "Software Engineer at Acme",
  countries: ["Peru"],
  location: "Austin, TX",
  bio: "I build payments systems.",
  featureMilestones: true,
};

describe("membersToWelcome", () => {
  it("only welcomes members who agreed to be featured, once", () => {
    const bea = { ...ana, slug: "bea-ruiz", featureMilestones: false };
    const cruz = { ...ana, slug: "cruz-diaz" };
    const issues = [{ body: `${welcomeMarker("cruz-diaz")}\nScheduled` }];
    assert.deepEqual(
      membersToWelcome([ana, bea, cruz], issues).map((member) => member.slug),
      ["ana-lopez"]
    );
    assert.deepEqual([...welcomedSlugs(issues)], ["cruz-diaz"]);
  });
});

describe("buildMemberWelcome", () => {
  it("welcomes the member by name and links their profile and LinkedIn", () => {
    const { text } = buildMemberWelcome({ member: ana, memberCount: 64 });
    const lines = text.split("\n\n");
    assert.equal(lines[0], "Welcome to Latina Dev, Ana López!");
    assert.equal(
      lines[1],
      "Ana just joined the directory: meet Ana López, Software Engineer at Acme with roots in Peru, based in Austin, TX."
    );
    assert.match(text, /In Ana's words: "I build payments systems\."/);
    assert.match(text, /https:\/\/latina\.dev\/members\/ana-lopez/);
    assert.match(text, /https:\/\/www\.linkedin\.com\/in\/ana-lopez/);
    assert.match(text, /free directory of 64 Latina software engineers/);
    assert.doesNotMatch(text, /Latinx/);
  });
});

describe("memberWelcomeDraftIssue", () => {
  it("carries the marker that keeps the member from being welcomed twice", () => {
    const issue = memberWelcomeDraftIssue(buildMemberWelcome({ member: ana, memberCount: 64 }));
    assert.ok(issue.startsWith(welcomeMarker("ana-lopez")));
    assert.match(issue, /\nWelcome to Latina Dev, Ana López!\n/);
  });

  it("counts as a feature in the weekly spotlight rotation", () => {
    const issue = memberWelcomeDraftIssue(buildMemberWelcome({ member: ana, memberCount: 64 }));
    assert.deepEqual(pastSpotlights([{ body: issue, createdAt: "2026-12-14" }]), [
      { slug: "ana-lopez", date: "2026-12-14" },
    ]);
  });
});
