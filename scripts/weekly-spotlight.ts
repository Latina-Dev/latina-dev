import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";

import { bufferConfig, schedulePost, scheduleTime } from "@/lib/buffer";
import { readMemberFiles } from "@/lib/getMembers";
import {
  buildWeeklySpotlight,
  isoWeek,
  pastSpotlights,
  pickSpotlight,
  scheduledPostIssue,
  spotlightMarker,
  SpotlightMember,
  weeklySpotlightIssue,
} from "@/lib/weeklySpotlight";

import { memberCardHtml, renderShareImage } from "./share-image";

// This week's "Latina Dev of the Week" LinkedIn post and its share image.
// Usage: tsx scripts/weekly-spotlight.ts [member-slug]
// With BUFFER_API_KEY and BUFFER_CHANNEL_ID set, it schedules the post on the Latina Dev page
// through Buffer, a day ahead (BUFFER_DELAY_HOURS), and writes weekly-spotlight/scheduled so the
// workflow files its issue as a closed record. Otherwise the issue is a draft for Frances to post.
// Without a slug, it picks a member who opted in (featureMilestones), using past spotlight issues, read from the JSON
// file at SPOTLIGHT_HISTORY (the output of `gh issue list --json body,createdAt`). Writes
// weekly-spotlight/post.txt, weekly-spotlight/issue.md and weekly-spotlight/share-image.png. Set
// RUN_URL to link the workflow run, where the image is uploaded, from the issue. If nobody has
// opted in, it writes nothing.

const outDir = "weekly-spotlight";

const readHistory = () => {
  const path = process.env.SPOTLIGHT_HISTORY;
  if (!path || !existsSync(path)) return [];
  return pastSpotlights(JSON.parse(readFileSync(path, "utf8")));
};

async function main() {
  const members: SpotlightMember[] = readMemberFiles().map(({ slug, data, content }) => ({
    name: data.name,
    slug,
    added: data.added,
    level: data.level,
    linkedin: data.linkedin,
    affiliation: data.affiliation,
    location: data.location,
    countries: data.countries,
    openTo: data.openTo,
    bio: content.trim() || undefined,
    featureMilestones: data.featureMilestones === true,
  }));

  const slug = process.argv[2];
  const member = slug
    ? members.find((candidate) => candidate.slug === slug)
    : pickSpotlight(members, readHistory());
  if (slug && !member) throw new Error(`no member profile named "${slug}" in data/members`);
  if (!member) {
    // Nothing is written, so the workflow opens no issue this week
    console.log(
      "::notice::No member has opted in to being featured yet, so there's no post this week."
    );
    return;
  }

  const spotlight = buildWeeklySpotlight({ week: isoWeek(), member, memberCount: members.length });

  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/post.txt`, spotlight.text + "\n");
  const imagePath = `${outDir}/share-image.png`;
  await renderShareImage(memberCardHtml(member, "Latina Dev of the Week"), imagePath);
  console.log(spotlight.text);

  // Someone picked by hand who hasn't opted in on their profile gets a draft, never an automatic post
  const buffer = member.featureMilestones ? bufferConfig() : undefined;
  if (!buffer) {
    writeFileSync(`${outDir}/issue.md`, weeklySpotlightIssue(spotlight, process.env.RUN_URL));
    return;
  }
  const post = await schedulePost(buffer, {
    text: spotlight.text,
    dueAt: scheduleTime(new Date(), Number(process.env.BUFFER_DELAY_HOURS || 24)),
    image: {
      file: readFileSync(imagePath),
      filename: `latina-dev-of-the-week-${member.slug}.png`,
      altText: `Latina Dev of the Week: ${member.name}`,
    },
  });
  writeFileSync(
    `${outDir}/issue.md`,
    scheduledPostIssue({
      marker: spotlightMarker(member.slug),
      label: "This week's Latina Dev of the Week post",
      member,
      text: spotlight.text,
      dueAt: new Date(post.dueAt),
    })
  );
  writeFileSync(`${outDir}/scheduled`, `${post.id}\n`);
  console.log(`Scheduled in Buffer as ${post.id} for ${post.dueAt}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
