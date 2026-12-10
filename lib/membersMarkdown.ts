import { readMemberFiles } from "@/lib/getMembers";
import { siteUrl } from "@/lib/site";

import { memberLevels } from "@/types/members";

export const membersPath = "/members";

/** Served at /members.md, the Markdown twin of /members.json */
export const membersFeedPath = "/members.md";

type MemberFile = ReturnType<typeof readMemberFiles>[number];

// Bios are Markdown already. Their headings would break this file's outline, so they become bold text.
const bioMarkdown = (content: string) =>
  content.trim().replace(/^#{1,6}\s+(.+)$/gm, (_, heading: string) => `**${heading.trim()}**`);

const memberSection = ({ slug, data, content }: MemberFile) => {
  const links = [
    `[Profile](${siteUrl}${membersPath}/${slug})`,
    `[LinkedIn](https://www.linkedin.com/in/${data.linkedin})`,
    data.github && `[GitHub](https://github.com/${data.github})`,
    data.twitter && `[X](https://x.com/${data.twitter})`,
    data.bluesky && `[Bluesky](https://bsky.app/profile/${data.bluesky})`,
    data.website && `[Website](${data.website})`,
    data.blog && `[Blog](${data.blog})`,
  ].filter(Boolean);

  const facts = [
    `- Level: ${data.level}`,
    data.affiliation && `- Affiliation: ${data.affiliation}`,
    data.countries?.length && `- Countries of heritage: ${data.countries.join(", ")}`,
    data.location && `- Based in: ${data.location}`,
    data.openTo?.length && `- Open to: ${data.openTo.join(", ")}`,
    `- Member since: ${data.added}`,
    `- Links: ${links.join(", ")}`,
  ].filter(Boolean);

  const bio = bioMarkdown(content);

  return [`## ${data.name}`, "", ...facts, "", ...(bio ? [bio, ""] : [])];
};

/**
 * Every member profile as plain Markdown, from the same files as /members.json.
 * Takes the member files as an argument so tests can pass their own.
 */
export const membersMarkdown = (files: MemberFile[] = readMemberFiles()) => {
  const members = [...files].sort((a, b) => a.slug.localeCompare(b.slug));
  const counts = memberLevels
    .map((level) => {
      const count = members.filter((member) => member.data.level === level).length;
      return count ? `${count} ${level === "Individual Contributor" ? "IC" : level}` : null;
    })
    .filter(Boolean);

  return [
    "# Latina software engineers in the Latina Dev directory",
    "",
    `${members.length} members (${counts.join(", ")}), each with a profile at ${siteUrl}${membersPath}/<slug>. The same data as JSON: ${siteUrl}/members.json`,
    "",
    ...members.flatMap(memberSection),
  ].join("\n");
};
