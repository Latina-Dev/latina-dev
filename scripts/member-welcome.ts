import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";

import { bufferConfig, schedulePost, scheduleTime } from "@/lib/buffer";
import { readMemberFiles } from "@/lib/getMembers";
import {
  buildMemberWelcome,
  membersToWelcome,
  memberWelcomeDraftIssue,
  welcomeMarker,
} from "@/lib/memberWelcome";
import { scheduledPostIssue, SpotlightMember } from "@/lib/weeklySpotlight";

import { memberCardHtml, renderShareImage } from "./share-image";

// Welcome posts on the Latina Dev LinkedIn page for newly approved members.
// Usage: tsx scripts/member-welcome.ts <member-slug>...
// or WELCOME_RECENT_DAYS=14 tsx scripts/member-welcome.ts, for everyone added in the last 14 days.
// Skips anyone without featureMilestones and anyone already welcomed, per past welcome issues read
// from the JSON file at WELCOME_HISTORY (`gh issue list --json body`). With BUFFER_API_KEY and
// BUFFER_CHANNEL_ID set, each post is scheduled through Buffer a day apart, starting a day ahead
// (BUFFER_DELAY_HOURS). For each member it writes member-welcome/<slug>.md, the issue body, plus
// member-welcome/<slug>.scheduled when Buffer scheduled it, and member-welcome/<slug>.png. With
// WELCOME_SAMPLE=true it drafts for everyone named, consent or not, and never posts.

const outDir = "member-welcome";

const readHistory = () => {
  const path = process.env.WELCOME_HISTORY;
  if (!path || !existsSync(path)) return [];
  return JSON.parse(readFileSync(path, "utf8")) as { body: string }[];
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

  // On a push, every member added in the last WELCOME_RECENT_DAYS days is a candidate, not only
  // the push's own additions, so a run GitHub replaced while another was busy isn't lost.
  // Anyone already welcomed is skipped, per the history.
  const recentDays = Number(process.env.WELCOME_RECENT_DAYS || 0);
  const since = new Date(Date.now() - recentDays * 86400_000).toISOString().slice(0, 10);
  const slugs = [
    ...new Set(
      recentDays
        ? members.filter((member) => member.added >= since).map((member) => member.slug)
        : process.argv.slice(2).filter(Boolean)
    ),
  ];
  const added = slugs.map((slug) => {
    const member = members.find((candidate) => candidate.slug === slug);
    if (!member) throw new Error(`no member profile named "${slug}" in data/members`);
    return member;
  });
  // Pull requests render a sample for whoever is named, with nothing posted
  const sample = process.env.WELCOME_SAMPLE === "true";
  const toWelcome = sample ? added : membersToWelcome(added, readHistory());
  for (const member of added.filter((m) => !toWelcome.includes(m))) {
    console.log(
      `::notice::Not welcoming ${member.slug}: ${member.featureMilestones ? "already welcomed" : "no consent to be featured on social media (featureMilestones)"}.`
    );
  }
  if (!toWelcome.length) return;

  mkdirSync(outDir, { recursive: true });
  const buffer = sample ? undefined : bufferConfig();
  const now = new Date();
  for (const [index, member] of toWelcome.entries()) {
    const welcome = buildMemberWelcome({ member, memberCount: members.length });
    const imagePath = `${outDir}/${member.slug}.png`;
    await renderShareImage(memberCardHtml(member, "Welcome to Latina Dev"), imagePath);
    console.log(welcome.text);

    if (!buffer) {
      writeFileSync(
        `${outDir}/${member.slug}.md`,
        memberWelcomeDraftIssue(welcome, process.env.RUN_URL)
      );
      continue;
    }
    const post = await schedulePost(buffer, {
      text: welcome.text,
      dueAt: scheduleTime(now, Number(process.env.BUFFER_DELAY_HOURS || 24), index),
      image: {
        file: readFileSync(imagePath),
        filename: `welcome-${member.slug}.png`,
        altText: `Welcome to Latina Dev, ${member.name}`,
      },
    });
    writeFileSync(
      `${outDir}/${member.slug}.md`,
      scheduledPostIssue({
        marker: welcomeMarker(member.slug),
        label: `The welcome post for ${member.name}`,
        member,
        text: welcome.text,
        dueAt: new Date(post.dueAt),
      })
    );
    writeFileSync(`${outDir}/${member.slug}.scheduled`, `${post.id}\n`);
    console.log(`Scheduled in Buffer as ${post.id} for ${post.dueAt}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
