import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newsletterContact, subscribeToNewsletter } from "@/lib/newsletter";

describe("newsletterContact", () => {
  it("splits the name and adds the contact to the newsletter segment", () => {
    assert.deepEqual(newsletterContact({ email: "a@b.co", name: "Ana María López" }, "seg"), {
      email: "a@b.co",
      first_name: "Ana",
      last_name: "María López",
      unsubscribed: false,
      segments: [{ id: "seg" }],
    });
    assert.deepEqual(newsletterContact({ email: "a@b.co" }, "seg"), {
      email: "a@b.co",
      unsubscribed: false,
      segments: [{ id: "seg" }],
    });
  });
});

describe("subscribeToNewsletter", () => {
  it("does nothing until Resend is set up", async () => {
    const saved = { ...process.env };
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_NEWSLETTER_SEGMENT_ID;
    try {
      assert.equal(await subscribeToNewsletter({ email: "a@b.co" }), false);
    } finally {
      Object.assign(process.env, saved);
    }
  });
});
