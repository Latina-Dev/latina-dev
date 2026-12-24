import { MemberFrontmatter } from "@/lib/memberSchema";
import { monthBounds, monthLabel } from "@/lib/monthlyPost";

// Latina Dev's yearly goals and the monthly scorecard that tracks them. Kept free of network and
// file access so it can be tested; scripts/goals-scorecard.ts gathers the numbers and writes the
// issue. Edit `goals` to change a target.

type GoalSource = "directory" | "analytics" | "manual";

export interface Goal {
  id: string;
  label: string;
  /** Left out until there is enough data to set one */
  target?: number;
  /** Where the number comes from, and what counts */
  measure: string;
  source: GoalSource;
  /** Value at the end of the previous year, when known */
  baseline?: number;
  format?: "count" | "dollars";
}

const goalYear = 2027;

/** Whether `month` (YYYY-MM) falls in the year the goals are for */
export const isGoalMonth = (month: string) => month.startsWith(`${goalYear}-`);

export const goals: Goal[] = [
  {
    id: "members",
    label: "Members in the directory",
    target: 150,
    baseline: 63,
    measure: "Profiles in data/members",
    source: "directory",
  },
  {
    id: "completeProfiles",
    label: "Complete profiles",
    target: 75,
    baseline: 1,
    measure: "Profiles with an affiliation filled in, a location and at least one open-to option",
    source: "directory",
  },
  {
    id: "milestoneOptIns",
    label: "Opted in to milestone posts",
    target: 40,
    baseline: 0,
    measure: "Profiles with featureMilestones: true",
    source: "directory",
  },
  {
    id: "linkedinFollowers",
    label: "LinkedIn Page followers",
    target: 300,
    baseline: 121,
    measure: "Follower count on the Latina Dev LinkedIn Page (Analytics > Followers)",
    source: "manual",
  },
  {
    id: "referralClicks",
    label: "Clicks to listed organizations last month",
    // Clicks have never been measured. Set this from January and February 2027 data.
    measure: "Outbound click events in Vercel Web Analytics",
    source: "analytics",
  },
  {
    id: "surveyResponses",
    label: "State of Latina Engineers survey responses",
    target: 100,
    baseline: 0,
    measure: "Responses in the survey form",
    source: "manual",
  },
  {
    id: "funding",
    label: "Funding raised",
    target: 1000,
    baseline: 0,
    measure: "Grants and donations received this year",
    source: "manual",
    format: "dollars",
  },
];

/** A profile is complete when it says where she works or studies, where she is, and what she's open to */
export const isCompleteProfile = (member: MemberFrontmatter) =>
  Boolean(member.affiliation && member.location && member.openTo?.length);

/** Numbers that come from the member files. Members are counted by `added` up to the end of `month` (YYYY-MM); profile fields are read as they are now */
export const directoryStats = (members: MemberFrontmatter[], month: string) => {
  const end = monthBounds(month).end.toISOString().slice(0, 10);
  const current = members.filter((member) => member.added < end);
  const year = month.slice(0, 4);
  return {
    members: current.length,
    completeProfiles: current.filter(isCompleteProfile).length,
    milestoneOptIns: current.filter((member) => member.featureMilestones).length,
    addedThisYear: current.filter((member) => member.added.startsWith(`${year}-`)).length,
    addedThisMonth: current.filter((member) => member.added.startsWith(`${month}-`)).length,
  };
};

/**
 * Total clicks in a Web Analytics aggregate response, whatever it was grouped by. Unlike the
 * referral report, it keeps the "Others" bucket and rows with no organization, so every click counts.
 */
export const totalClicks = (body: unknown) => {
  const data = (body as { data?: unknown })?.data;
  if (!Array.isArray(data)) throw new Error("Web Analytics response has no data array");
  return data.reduce((sum: number, row: { count?: unknown }) => sum + (Number(row.count) || 0), 0);
};

/** Share of the way from the starting value (0 when unknown) to the target, as a whole percent from 0 to 100 */
const progress = (value: number, goal: Goal) => {
  const start = goal.baseline ?? 0;
  // No target, or one that isn't above the start, has no meaningful share
  if (goal.target === undefined || goal.target <= start) return "";
  const share = Math.round(((value - start) / (goal.target - start)) * 100);
  return `${Math.max(0, Math.min(100, share))}%`;
};

/** Share of the year gone by the end of `month`, so progress can be compared with the calendar */
export const yearElapsed = (month: string) => Math.round((Number(month.slice(5, 7)) / 12) * 100);

const formatValue = (value: number, goal: Goal) =>
  goal.format === "dollars" ? `$${value.toLocaleString("en-US")}` : value.toLocaleString("en-US");

export interface ScorecardInput {
  month: string;
  directory: ReturnType<typeof directoryStats>;
  /** Clicks last month, or why the number is missing */
  referralClicks: number | { missing: string };
  runUrl?: string;
}

export const scorecardTitle = (month: string) =>
  `${goalYear} goals scorecard, ${monthLabel(month)}`;

export const scorecardIssue = ({ month, directory, referralClicks, runUrl }: ScorecardInput) => {
  if (!isGoalMonth(month))
    throw new Error(`${month} is outside ${goalYear}, the year the goals are for`);
  const automatic: Record<string, number | { missing: string }> = {
    members: directory.members,
    completeProfiles: directory.completeProfiles,
    milestoneOptIns: directory.milestoneOptIns,
    referralClicks,
  };

  const rows = goals.map((goal) => {
    const start = goal.baseline === undefined ? "" : formatValue(goal.baseline, goal);
    const target = goal.target === undefined ? "_not set yet_" : formatValue(goal.target, goal);
    if (goal.source === "manual") {
      return `| ${goal.label} | ${start} | _add below_ | ${target} | | ${goal.measure} |`;
    }
    const value = automatic[goal.id];
    if (typeof value !== "number") {
      return `| ${goal.label} | ${start} | not measured | ${target} | | ${value.missing} |`;
    }
    const now = formatValue(value, goal);
    const done = progress(value, goal);
    return `| ${goal.label} | ${start} | ${now} | ${target} | ${done} | ${goal.measure} |`;
  });

  const manual = goals.filter((goal) => goal.source === "manual");
  const elapsed = yearElapsed(month);

  return [
    `Where Latina Dev stands on its ${goalYear} goals at the end of ${monthLabel(month)}. ${elapsed}% of the year has gone by.`,
    "",
    `| Goal | Start of ${goalYear} | Now | Target | Progress | How it's measured |`,
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    `New profiles: ${directory.addedThisMonth} this month, ${directory.addedThisYear} this year.`,
    "",
    "Complete profiles and opt-ins are counted from the member files as they are on the day this runs, since edits keep the date a profile was added.",
    "",
    "### Numbers to add by hand",
    "",
    "Reply with these, then close the issue:",
    "",
    ...manual.map((goal) => `- [ ] ${goal.label}: ${goal.measure}`),
    "",
    "Targets live in `lib/goals.ts`.",
    ...(runUrl ? ["", `[Workflow run](${runUrl})`] : []),
    "",
  ].join("\n");
};
