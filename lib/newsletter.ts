// The Latina Dev email newsletter list. New members agree to get the newsletter when they join
// (see lib/joinTerms.ts), so an approved new profile adds its LinkedIn email to a Resend segment.
// Emails never go in the repo. Until RESEND_API_KEY and RESEND_NEWSLETTER_SEGMENT_ID are set, it
// does nothing.

export interface Subscriber {
  email: string;
  name?: string; // full name, split into first and last for Resend
}

/** The Resend create-contact request body for a subscriber */
export const newsletterContact = ({ email, name }: Subscriber, segmentId: string) => {
  const [first, ...rest] = (name ?? "").trim().split(/\s+/);
  return {
    email,
    ...(first ? { first_name: first } : {}),
    ...(rest.length ? { last_name: rest.join(" ") } : {}),
    unsubscribed: false,
    segments: [{ id: segmentId }],
  };
};

/**
 * Add a new member to the newsletter list
 * @returns false when the newsletter isn't set up, true once the contact is added
 */
export const subscribeToNewsletter = async (subscriber: Subscriber) => {
  const apiKey = process.env.RESEND_API_KEY;
  const segmentId = process.env.RESEND_NEWSLETTER_SEGMENT_ID;
  if (!apiKey || !segmentId) return false;
  const response = await fetch("https://api.resend.com/contacts", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(newsletterContact(subscriber, segmentId)),
    // Runs after the Slack reply, so a slow Resend mustn't hold the function open
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Resend contacts failed: ${response.status} ${await response.text()}`);
  }
  return true;
};
