import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  directoryStats,
  goals,
  isCompleteProfile,
  isGoalMonth,
  scorecardIssue,
  scorecardTitle,
  totalClicks,
  yearElapsed,
} from "@/lib/goals";
import { MemberFrontmatter } from "@/lib/memberSchema";

const member = (overrides: Partial<MemberFrontmatter> = {}): MemberFrontmatter => ({
  name: "Ana",
  added: "2023-05-01",
  level: "Leader",
  linkedin: "ana",
  ...overrides,
});

const complete = { affiliation: "Acme", location: "Austin, TX", openTo: ["Mentoring" as const] };

describe("goals", () => {
  it("have unique ids and targets above their starting values", () => {
    assert.equal(new Set(goals.map((goal) => goal.id)).size, goals.length);
    goals
      .filter((goal) => goal.target !== undefined)
      .forEach((goal) => assert.ok(goal.target! > (goal.baseline ?? 0), goal.id));
  });
});

describe("isCompleteProfile", () => {
  it("needs a company or school, a location and an open-to option", () => {
    assert.equal(isCompleteProfile(member(complete)), true);
    assert.equal(isCompleteProfile(member({ ...complete, location: undefined })), false);
    assert.equal(isCompleteProfile(member({ ...complete, affiliation: undefined })), false);
    assert.equal(isCompleteProfile(member({ ...complete, openTo: undefined })), false);
  });
});

describe("directoryStats", () => {
  const members = [
    member(),
    member({ ...complete, featureMilestones: true, added: "2027-01-10" }),
    member({ added: "2027-02-03" }),
  ];

  it("counts members as of the end of the month", () => {
    assert.deepEqual(directoryStats(members, "2027-01"), {
      members: 2,
      completeProfiles: 1,
      milestoneOptIns: 1,
      addedThisYear: 1,
      addedThisMonth: 1,
    });
    assert.equal(directoryStats(members, "2027-02").members, 3);
    assert.equal(directoryStats(members, "2027-02").addedThisYear, 2);
  });
});

describe("totalClicks", () => {
  it("adds up every row", () => {
    assert.equal(totalClicks({ data: [{ count: 3 }, { count: "4" }, {}] }), 7);
  });

  it("rejects a response with no data", () => {
    assert.throws(() => totalClicks({}));
  });
});

describe("yearElapsed", () => {
  it("is the share of the year gone by the end of the month", () => {
    assert.equal(yearElapsed("2027-06"), 50);
    assert.equal(yearElapsed("2027-12"), 100);
  });
});

describe("scorecardIssue", () => {
  const directory = directoryStats([member(complete)], "2027-03");

  it("shows measured numbers with progress", () => {
    const body = scorecardIssue({ month: "2027-03", directory, referralClicks: 50 });
    assert.match(body, /\| Members in the directory \| 63 \| 1 \| 150 \| 0% \|/);
    assert.match(
      body,
      /\| Clicks to listed organizations last month \|  \| 50 \| _not set yet_ \|  \|/
    );
    assert.match(body, /25% of the year has gone by/);
    assert.match(body, /\$1,000/);
  });

  it("counts progress from the start of the year", () => {
    const grown = directoryStats(
      Array.from({ length: 106 }, () => member()),
      "2027-06"
    );
    const body = scorecardIssue({ month: "2027-06", directory: grown, referralClicks: 0 });
    assert.match(body, /\| Members in the directory \| 63 \| 106 \| 150 \| 49% \|/);
  });

  it("says why clicks are missing", () => {
    const body = scorecardIssue({
      month: "2027-03",
      directory,
      referralClicks: { missing: "Add the VERCEL_TOKEN repository secret" },
    });
    assert.match(body, /not measured \| _not set yet_ \| \| Add the VERCEL_TOKEN/);
  });

  it("lists the numbers to add by hand", () => {
    const body = scorecardIssue({ month: "2027-03", directory, referralClicks: 0 });
    assert.match(body, /- \[ \] LinkedIn Page followers/);
    assert.match(body, /- \[ \] Funding raised/);
  });
});

describe("isGoalMonth", () => {
  it("is only true in the goals year", () => {
    assert.equal(isGoalMonth("2027-01"), true);
    assert.equal(isGoalMonth("2026-12"), false);
  });

  it("stops a scorecard for another year", () => {
    const directory = directoryStats([], "2026-12");
    assert.throws(() => scorecardIssue({ month: "2026-12", directory, referralClicks: 0 }));
  });
});

describe("scorecardTitle", () => {
  it("names the year and month", () => {
    assert.equal(scorecardTitle("2027-03"), "2027 goals scorecard, March 2027");
  });
});
