import { readMemberFiles } from "@/lib/getMembers";
import { siteUrl } from "@/lib/site";

import { memberLevels } from "@/types/members";

export const membersPath = "/members";

/** Served at /members.md, the Markdown twin of /members.json */
export const membersFeedPath = "/members.md";

type MemberFile = ReturnType<typeof readMemberFiles>[number];

const atxHeading = /^ {0,3}#{1,6}(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const setextUnderline = /^ {0,3}(?:=+|-+)[ \t]*$/;
const fence = /^ {0,3}(`{3,}|~{3,})/;

const bold = (heading: string) => (heading.trim() ? `**${heading.trim()}**` : "");

/**
 * Bios are Markdown already. Their headings would break this file's outline, so they become bold text.
 * Covers ATX headings with up to three leading spaces and Setext headings, and leaves code fences alone.
 */
export const bioMarkdown = (content: string) => {
  const lines = content.trim().split("\n");
  const out: string[] = [];
  let openFence: string | null = null;

  for (const line of lines) {
    const fenceMatch = line.match(fence);
    if (openFence) {
      if (
        fenceMatch &&
        fenceMatch[1][0] === openFence[0] &&
        fenceMatch[1].length >= openFence.length
      ) {
        openFence = null;
      }
      out.push(line);
      continue;
    }
    if (fenceMatch) {
      openFence = fenceMatch[1];
      out.push(line);
      continue;
    }

    const atx = line.match(atxHeading);
    if (atx) {
      out.push(bold(atx[1] ?? ""));
      continue;
    }

    // A Setext underline turns the paragraph line above it into a heading
    const previous = out[out.length - 1];
    if (
      setextUnderline.test(line) &&
      previous !== undefined &&
      previous.trim() !== "" &&
      !/^\*\*.*\*\*$/.test(previous) &&
      !/^ {0,3}([-*+]|\d+[.)])\s/.test(previous) &&
      !/^ {0,3}>/.test(previous)
    ) {
      out[out.length - 1] = bold(previous);
      continue;
    }

    out.push(line);
  }

  return out.join("\n");
};

/** Escapes Markdown punctuation in plain-text fields such as names */
export const plain = (value: string) => value.replace(/[\\`*_[\]<>#|]/g, "\\$&");

const memberSection = ({ slug, data, content }: MemberFile) => {
  const links = [
    `[Profile](${siteUrl}${membersPath}/${slug})`,
    `[LinkedIn](https://www.linkedin.com/in/${encodeURIComponent(data.linkedin)})`,
    data.github && `[GitHub](https://github.com/${data.github})`,
    data.twitter && `[X](https://x.com/${data.twitter})`,
    data.bluesky && `[Bluesky](https://bsky.app/profile/${data.bluesky})`,
    data.website && `[Website](<${data.website}>)`,
    data.blog && `[Blog](<${data.blog}>)`,
  ].filter(Boolean);

  const facts = [
    `- Level: ${data.level}`,
    data.affiliation && `- Affiliation: ${plain(data.affiliation)}`,
    data.countries?.length && `- Countries of heritage: ${data.countries.join(", ")}`,
    data.location && `- Based in: ${plain(data.location)}`,
    data.openTo?.length && `- Open to: ${data.openTo.join(", ")}`,
    `- Member since: ${data.added}`,
    `- Links: ${links.join(", ")}`,
  ].filter(Boolean);

  const bio = bioMarkdown(content);

  return [`## ${plain(data.name)}`, "", ...facts, "", ...(bio ? [bio, ""] : [])];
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
