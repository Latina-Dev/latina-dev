import { mkdirSync, writeFileSync } from "fs";

import { readMemberFiles } from "@/lib/getMembers";
import { directoryStats, scorecardIssue, scorecardTitle, totalClicks } from "@/lib/goals";
import { isMonth, previousMonth } from "@/lib/monthlyPost";
import { aggregateQuery } from "@/lib/referralReport";

// Writes goals-scorecard/title.txt and issue.md: progress on the yearly goals at the end of a month
// (YYYY-MM, default: last month). Member numbers come from data/members. Clicks come from Vercel Web
// Analytics when VERCEL_TOKEN, VERCEL_TEAM_ID and VERCEL_PROJECT_ID are set; otherwise the
// scorecard says why they're missing. Set RUN_URL to link the run.

const outDir = "goals-scorecard";

const fetchClicks = async (month: string): Promise<number | { missing: string }> => {
  const { VERCEL_TOKEN, VERCEL_TEAM_ID, VERCEL_PROJECT_ID } = process.env;
  if (!VERCEL_TOKEN || !VERCEL_TEAM_ID || !VERCEL_PROJECT_ID) {
    return { missing: "Add the VERCEL_TOKEN repository secret" };
  }
  const query = aggregateQuery(month, VERCEL_TEAM_ID, VERCEL_PROJECT_ID);
  const response = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/events/aggregate?${query}`,
    { headers: { Authorization: `Bearer ${VERCEL_TOKEN}` } }
  );
  if (response.status === 404) {
    return { missing: "Turn on Web Analytics for the latina-dev Vercel project" };
  }
  if (!response.ok) {
    return { missing: `Web Analytics API answered ${response.status}` };
  }
  return totalClicks(await response.json());
};

const main = async () => {
  const month = process.argv[2] || previousMonth();
  if (!isMonth(month)) throw new Error(`month must be YYYY-MM, got "${month}"`);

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
