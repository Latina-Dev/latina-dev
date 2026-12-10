import type { AllMiddlewareArgs, SlackEventMiddlewareArgs } from "@slack/bolt";
import { askCoach } from "~/lib/ai/coach";
import { hasLoggedWins } from "~/lib/madrina/store";
import { feedbackBlock } from "~/lib/slack/feedback";
import { markdownToBlocks } from "~/lib/slack/format";

const appMentionCallback = async ({
  event,
  client,
  say,
  logger,
}: AllMiddlewareArgs & SlackEventMiddlewareArgs<"app_mention">) => {
  const thread_ts = event.thread_ts || event.ts;
  const question = event.text.replace(/<@[A-Z0-9]+>/g, "").trim();
  try {
    const reply = await askCoach(question, event.user);
    const blocks = [...markdownToBlocks(reply), feedbackBlock()];
    // The prompt includes this member's own logged wins, so the answer goes only to
    // them. Everyone else in the channel never sees it.
    if (event.user && hasLoggedWins(event.user)) {
      await client.chat.postEphemeral({
        channel: event.channel,
        user: event.user,
        text: reply,
        blocks,
        // Slack only shows a threaded ephemeral when the thread already exists, so a
        // top-level mention gets a top-level private reply.
        ...(event.thread_ts ? { thread_ts: event.thread_ts } : {}),
      });
    } else {
      await say({ text: reply, blocks, thread_ts });
    }
  } catch (error) {
    logger.error("app_mention handler failed:", error);
    await say({
      text: "Sorry, I hit a snag. Try me again in a moment?",
      thread_ts,
    });
  }
};

export default appMentionCallback;
