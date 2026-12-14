import { after } from "next/server";

import { subscribeToNewsletter } from "@/lib/newsletter";
import {
  approvePull,
  closedNotMerged,
  NotMergeableError,
  OutdatedReviewError,
  rejectPull,
} from "@/lib/profiles/github";
import {
  closeReviewMessage,
  isApprover,
  isValidSlackSignature,
  parseReviewValue,
  replyInThread,
} from "@/lib/profiles/slack";

interface BlockActionPayload {
  type: string;
  user: { id: string };
  channel: { id: string };
  message: { ts: string; blocks?: { type: string; text?: { text: string } }[] };
  actions: { action_id: string; value: string }[];
}

/** Subscribe an approved new member, saying how it went in the review message's outcome */
const addToNewsletter = async (email: string, summary?: string) => {
  // The summary's first line is "*New profile: <name>*"
  const name = /^\*[^:*]+: ([^*\n]+)\*/
    .exec(summary ?? "")?.[1]
    ?.replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  try {
    return (await subscribeToNewsletter({ email, name })) ? " Added to the newsletter." : "";
  } catch (error) {
    // The profile is approved either way; the organizer can add them to the list by hand
    console.error(error);
    return " Couldn't add them to the newsletter, so add them by hand.";
  }
};

/**
 * Handles the Approve and Reject buttons on profile review messages in Slack.
 * Slack needs an answer within three seconds, so the GitHub work runs after responding.
 */
export async function POST(request: Request) {
  const body = await request.text();
  const valid = isValidSlackSignature(
    process.env.SLACK_SIGNING_SECRET ?? "",
    request.headers.get("x-slack-request-timestamp"),
    body,
    request.headers.get("x-slack-signature")
  );
  if (!valid) return new Response("Invalid signature", { status: 401 });

  const raw = new URLSearchParams(body).get("payload");
  if (!raw) return new Response("Missing payload", { status: 400 });
  let payload: BlockActionPayload;
  try {
    payload = JSON.parse(raw) as BlockActionPayload;
  } catch {
    return new Response("Malformed payload", { status: 400 });
  }
  const action = payload.actions?.[0];
  if (payload.type !== "block_actions" || !action) return new Response(null, { status: 200 });

  const channel = payload.channel.id;
  const ts = payload.message.ts;
  if (!isApprover(payload.user.id)) {
    after(() =>
      replyInThread(channel, ts, `<@${payload.user.id}> isn't set up to review profiles.`)
    );
    return new Response(null, { status: 200 });
  }

  // Buttons carry "<pull number>:<head sha>" for the commit the reviewer was shown, and Approve on
  // a new profile also carries the member's email for the newsletter
  const review = parseReviewValue(action.value ?? "");
  if (!review) return new Response("Invalid pull request", { status: 400 });
  const { pullNumber, headSha, email } = review;
  const summary = payload.message.blocks?.find((block) => block.type === "section")?.text?.text;

  after(async () => {
    try {
      let outcome: string;
      if (action.action_id === "approve_profile") {
        const result = await approvePull(pullNumber, headSha);
        outcome = `Approved by <@${payload.user.id}>: ${result}.`;
        // Only a profile that made it into the directory joins the newsletter
        if (email && result !== closedNotMerged) outcome += await addToNewsletter(email, summary);
      } else if (action.action_id === "reject_profile") {
        outcome = `Rejected by <@${payload.user.id}>: ${await rejectPull(pullNumber, headSha)}.`;
      } else {
        return;
      }
      await closeReviewMessage(channel, ts, summary ?? `Pull request #${pullNumber}`, outcome);
    } catch (error) {
      try {
        // A stale message can never act, so retire its buttons rather than keep offering them
        if (error instanceof OutdatedReviewError) {
          await closeReviewMessage(
            channel,
            ts,
            summary ?? `Pull request #${pullNumber}`,
            error.message
          );
          return;
        }
        // Expected while checks run; keep the buttons so the organizer can press Approve again
        if (error instanceof NotMergeableError) {
          await replyInThread(channel, ts, error.message);
          return;
        }
        console.error(error);
        await replyInThread(
          channel,
          ts,
          `That didn't work: ${error instanceof Error ? error.message.slice(0, 300) : "unknown error"}`
        );
      } catch (slackError) {
        // Slack itself failed, so there's nowhere to tell the organizer; keep it in the logs
        console.error(slackError);
      }
    }
  });

  return new Response(null, { status: 200 });
}
