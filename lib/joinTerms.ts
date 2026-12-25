// What a new member agrees to by joining Latina Dev. Shown on /add-member and on the profile
// form, where a new member must tick the box before sending their profile. Being listed and
// discoverable is mandatory (Frances, 2026-10-13); being featured on Latina Dev's social accounts
// and getting the newsletter are part of joining too (Frances, 2026-12-14). Existing members gave
// consent to be listed before this, so they're asked separately before being featured on social.

export interface JoinTerm {
  title: string;
  body: string;
}

export const joinTerms: JoinTerm[] = [
  {
    title: "Listed on latina.dev",
    body: "Your profile is public on the website, and search engines can find it.",
  },
  {
    title: "Findable by AI assistants",
    body: "Our MCP server and data feeds let AI assistants search the directory and point people to your profile.",
  },
  {
    title: "Featured on our LinkedIn page",
    body: "We welcome you and feature members on the Latina Dev LinkedIn page, tagging you when we can. Follow the page, since LinkedIn only lets a page tag its followers.",
  },
  {
    title: "Our email newsletter",
    body: "We email you the Latina Dev newsletter, using the email on your LinkedIn account. Unsubscribe any time from any email.",
  },
];

/** Name of the checkbox a new member ticks to agree to `joinTerms` */
export const joinTermsField = "agreeToJoinTerms";
