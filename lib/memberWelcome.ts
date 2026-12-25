import { siteUrl } from "@/lib/site";
import {
  bioExcerpt,
  joinCallToAction,
  linkedinUrl,
  memberIntro,
  SpotlightMember,
} from "@/lib/weeklySpotlight";

// The LinkedIn post that welcomes a new member on the Latina Dev page, once their profile is
// approved. New members agree to it when they join (lib/joinTerms.ts), which sets featureMilestones.
// Anyone without it isn't posted about.

export interface MemberWelcome {
  member: SpotlightMember;
  text: string;
}

export const welcomeMarker = (slug: string) => `<!-- member-welcome: ${slug} -->`;

/** Slugs that already have a welcome issue, from the marker each issue body carries */
export const welcomedSlugs = (issues: { body: string }[]) =>
  new Set(
    issues.flatMap(({ body }) =>
      [...body.matchAll(/<!-- member-welcome: ([a-z0-9-]+) -->/g)].map((match) => match[1])
    )
  );

/** New members to welcome: those who agreed to be featured and haven't been welcomed yet */
export const membersToWelcome = (
  added: SpotlightMember[],
  issues: { body: string }[]
): SpotlightMember[] => {
  const welcomed = welcomedSlugs(issues);
  return added.filter((member) => member.featureMilestones && !welcomed.has(member.slug));
};

export const buildMemberWelcome = ({
  member,
  memberCount,
}: {
  member: SpotlightMember;
  memberCount: number;
}): MemberWelcome => {
  const firstName = member.name.split(" ")[0];
  const sections = [
    // The first line is all LinkedIn shows before "see more"
    `Welcome to Latina Dev, ${member.name}!`,
    memberIntro(member, `${firstName} just joined the directory: meet ${member.name}`),
    member.bio ? `In ${firstName}'s words: "${bioExcerpt(member.bio, 300)}"` : "",
    `See ${firstName}'s profile: ${siteUrl}/members/${member.slug}`,
    `Say hi and connect with ${firstName} on LinkedIn: ${linkedinUrl(member.linkedin)}`,
    joinCallToAction(memberCount),
    "#LatinasInTech #WomenInTech #SoftwareEngineering",
  ].filter(Boolean);
  return { member, text: sections.join("\n\n") };
};

/** The issue that drafts a welcome for Frances to post when Buffer isn't set up */
export const memberWelcomeDraftIssue = (welcome: MemberWelcome, runUrl?: string) =>
  [
    welcomeMarker(welcome.member.slug),
    `${welcome.member.name} just joined Latina Dev. Here's a draft welcome post for the Latina Dev LinkedIn page. Edit it as you like, then post it from the page.`,
    "",
    "```text",
    welcome.text,
    "```",
    "",
    `**Share image:** download \`welcome-images\` from the Artifacts of ${runUrl ? `[this run](${runUrl})` : "the workflow run"} and attach \`${welcome.member.slug}.png\`.`,
    "",
    `**Tag on LinkedIn:** type @ and their name in the post to mention them: ${linkedinUrl(welcome.member.linkedin)}`,
    "",
    "Close this issue once it's posted. Set the BUFFER_API_KEY and BUFFER_CHANNEL_ID secrets to have these posts scheduled automatically instead.",
  ]
    .join("\n")
    .concat("\n");
