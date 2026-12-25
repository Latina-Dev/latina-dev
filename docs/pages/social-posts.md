---
title: "LinkedIn Posts and the Newsletter"
---

Latina Dev posts about members on the [Latina Dev LinkedIn page](https://www.linkedin.com/company/latina-dev) without anyone posting by hand, through [Buffer](https://buffer.com). LinkedIn only lets approved partners post to a page through its own API, and Buffer is one.

## What gets posted

| Post                   | When                                             | Who                                                                   | Workflow                                 |
| ---------------------- | ------------------------------------------------ | --------------------------------------------------------------------- | ---------------------------------------- |
| Welcome to Latina Dev  | When a new profile is merged into `data/members` | The new member                                                        | `.github/workflows/member-welcome.yml`   |
| Latina Dev of the Week | Mondays at 15:00 UTC                             | One past member at a time, so everyone gets a turn before any repeats | `.github/workflows/weekly-spotlight.yml` |
| Monthly post           | The 1st of each month                            | Last month's new members, resources and guides                        | `.github/workflows/monthly-post.yml`     |

Each welcome and spotlight is scheduled in Buffer a day ahead, with a share image. A closed GitHub issue (labeled `member-welcome` or `weekly-spotlight`) records each one, so nobody is welcomed twice and the spotlight rotation knows who's had a turn. The monthly post is still a draft issue for Frances.

## Consent

Only members with `featureMilestones: true` in their profile get a welcome or a spotlight. The monthly post is older and still lists members added that month (up to 10 by name, then "and N more"), since everyone is opted in to discovery.

- **New members** agree to it when they join. The form on `/profile` lists what joining means (listed on latina.dev, findable through the MCP server, featured and tagged on the LinkedIn page, and the newsletter) and won't send a new profile until they tick the box. The list lives in `lib/joinTerms.ts`.
- **Existing members** joined before that, so they're asked first, in the LinkedIn message Frances sends with their claim link. They say yes by ticking "OK to feature and tag me on Latina Dev's social accounts" when they claim or edit their profile. Unticking it stops new posts. A post already scheduled in Buffer stays in the queue, so if someone asks to stop, delete their queued post in Buffer too.

## Tagging

Buffer's API can't tag people. A LinkedIn mention needs the person's member id as Buffer's LinkedIn app sees it, LinkedIn gives every app a different id for the same person, and Buffer's API has no way to look someone up. So each post names the member and links their LinkedIn profile.

To tag someone, open the post in Buffer's queue before it goes out (the issue says when) and type @ and their name. LinkedIn only lets a page tag people who follow it, which is why the join terms ask members to follow the page.

## Setup

1. In Buffer, connect the Latina Dev LinkedIn page as a channel. Frances must be an admin of the page.
2. Create an API key at [publish.buffer.com/settings/api](https://publish.buffer.com/settings/api).
3. In the repository's **Settings → Secrets and variables → Actions**, add:
   - Secret `BUFFER_API_KEY`: the API key.
   - Secret `BUFFER_CHANNEL_ID`: the Latina Dev page's channel id (the id in the channel's URL in Buffer).
   - Optional variable `BUFFER_ORGANIZATION_ID`: only if the Buffer account has more than one organization.
   - Optional variable `BUFFER_DELAY_HOURS`: how far ahead posts are scheduled, 24 by default.

Until both secrets are set, the workflows open draft issues for Frances instead, as before. Pull requests that change the generators render a sample and never post.

## Newsletter

New members agree to get the Latina Dev newsletter. When an organizer presses **Approve** on a new profile in Slack, the email from their LinkedIn sign-in is added to a [Resend](https://resend.com) segment. The email never goes in the repository. Set these in Vercel for Production:

- `RESEND_API_KEY`: a Resend API key with full access.
- `RESEND_NEWSLETTER_SEGMENT_ID`: the segment for the newsletter.

Until both are set, nothing is added. Claims and edits of existing profiles don't add anyone, since those members haven't agreed to the newsletter. Every newsletter email needs an unsubscribe link, which Resend broadcasts include.
