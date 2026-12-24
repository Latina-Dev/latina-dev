import { mkdirSync, writeFileSync } from "fs";

import { readMemberFiles } from "@/lib/getMembers";
import {
  directoryStats,
  isGoalMonth,
  scorecardIssue,
  scorecardTitle,
  totalClicks,
} from "@/lib/goals";
import { isMonth, previousMonth } from "@/lib/monthlyPost";
import { aggregateQuery } from "@/lib/referralReport";

// Writes goals-scorecard/title.txt and issue.md: progress on the yearly goals at the end of a month
// (YYYY-MM, default: last month). Member numbers come from data/members. Clicks come from Vercel Web
// Analytics when VERCEL_TOKEN, VERCEL_TEAM_ID and VERCEL_PROJECT_ID are set; otherwise the
// scorecard says why they're missing. Writes nothing for a month outside the goals year. Set
// RUN_URL to link the run.

const outDir = "goals-scorecard";

const fetchClicks = async (month: string): Promise<number | { missing: string }> => {
  const { VERCEL_TOKEN, VERCEL_TEAM_ID, VERCEL_PROJECT_ID } = process.env;
  if (!VERCEL_TOKEN || !VERCEL_TEAM_ID || !VERCEL_PROJECT_ID) {
    return { missing: "Add the VERCEL_TOKEN repository secret" };
  }
  const query = aggregateQuery(month, VERCEL_TEAM_ID, VERCEL_PROJECT_ID);
  // Network errors and timeouts fail the run, like a bad token
  const response = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/events/aggregate?${query}`,
    { headers: { Authorization: `Bearer ${VERCEL_TOKEN}` }, signal: AbortSignal.timeout(30_000) }
  );
  if (response.status === 404) {
    return {
      missing: "Web Analytics answered 404: turn it on for latina-dev, or check the project IDs",
    };
  }
  // A bad or under-scoped token should fail the run, not hide in the table
  if (response.status === 401 || response.status === 403) {
    throw new Error(`Web Analytics API answered ${response.status}: check the VERCEL_TOKEN secret`);
  }
  // Fail on anything else (429, 5xx) so a rerun can fill the number in before an issue exists
  if (!response.ok) {
    throw new Error(`Web Analytics API answered ${response.status}`);
  }
  return totalClicks(await response.json());
};

const main = async () => {
  const month = process.argv[2] || previousMonth();
  if (!isMonth(month)) throw new Error(`month must be YYYY-MM, got "${month}"`);
  // The January run reports December of the year before, which the goals don't cover
  if (!isGoalMonth(month)) {
    console.log(`${month} is outside the goals year, so no scorecard`);
    return;
  }

  const directory = directoryStats(
    readMemberFiles().map(({ data }) => data),
    month
  );
  const referralClicks = await fetchClicks(month);

  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/title.txt`, `${scorecardTitle(month)}\n`);
  writeFileSync(
    `${outDir}/issue.md`,
    scorecardIssue({ month, directory, referralClicks, runUrl: process.env.RUN_URL })
  );
  console.log(`${scorecardTitle(month)}: ${directory.members} members`);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
