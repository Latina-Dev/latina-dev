import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";

import {
  isApprover,
  isValidSlackSignature,
  parseReviewValue,
  reviewMessage,
} from "@/lib/profiles/slack";

const secret = "test-secret";
const sign = (timestamp: string, body: string) =>
  `v0=${createHmac("sha256", secret).update(`v0:${timestamp}:${body}`).digest("hex")}`;

describe("isValidSlackSignature", () => {
  const now = 1_700_000_000;
  const timestamp = String(now);
  const body = "payload=%7B%7D";

  it("accepts a correctly signed, recent request", () => {
    assert.equal(isValidSlackSignature(secret, timestamp, body, sign(timestamp, body), now), true);
  });

  it("rejects a tampered body", () => {
    assert.equal(
      isValidSlackSignature(secret, timestamp, `${body}x`, sign(timestamp, body), now),
      false
    );
  });

  it("rejects an old request", () => {
    const old = String(now - 60 * 10);
    assert.equal(isValidSlackSignature(secret, old, body, sign(old, body), now), false);
  });

  it("rejects missing headers or secret", () => {
    assert.equal(isValidSlackSignature(secret, null, body, sign(timestamp, body), now), false);
    assert.equal(isValidSlackSignature("", timestamp, body, sign(timestamp, body), now), false);
  });
});

describe("reviewMessage", () => {
  it("escapes member text and carries the pull request and reviewed commit on both buttons", () => {
    const message = reviewMessage({
      kind: "new",
      pullNumber: 42,
      headSha: "a".repeat(40),
      pullUrl: "https://github.com/Latina-Dev/latina-dev/pull/42",
      profileName: "Ana <script>",
      linkedinName: "Ana",
      linkedinHandle: "ana-example",
    });
    const section = message.blocks[0] as { text: { text: string } };
    assert.match(section.text.text, /Ana &lt;script&gt;/);
    const actions = message.blocks[1] as { elements: { value: string }[] };
    assert.deepEqual(
      actions.elements.map((button) => button.value),
      [`42:${"a".repeat(40)}`, `42:${"a".repeat(40)}`]
    );
  });
});

describe("approve value", () => {
  const request = {
    pullNumber: 42,
    headSha: "b".repeat(40),
    pullUrl: "https://github.com/Latina-Dev/latina-dev/pull/42",
    profileName: "Ana",
    linkedinName: "Ana",
    linkedinHandle: "ana-example",
    email: "ana@example.com",
  };
  const values = (kind: "new" | "edit") =>
    (
      reviewMessage({ ...request, kind }).blocks[1] as { elements: { value: string }[] }
    ).elements.map((button) => button.value);

  it("carries a new member's email on Approve only, for the newsletter", () => {
    assert.deepEqual(values("new"), [
      `42:${"b".repeat(40)}:ana@example.com`,
      `42:${"b".repeat(40)}`,
    ]);
    assert.deepEqual(values("edit"), [`42:${"b".repeat(40)}`, `42:${"b".repeat(40)}`]);
  });

  it("reads button values back", () => {
    assert.deepEqual(parseReviewValue(`42:${"b".repeat(40)}:ana@example.com`), {
      pullNumber: 42,
      headSha: "b".repeat(40),
      email: "ana@example.com",
    });
    assert.deepEqual(parseReviewValue(`7:${"c".repeat(40)}`), {
      pullNumber: 7,
      headSha: "c".repeat(40),
      email: undefined,
    });
    assert.equal(parseReviewValue("0:abc"), undefined);
    assert.equal(parseReviewValue(`42:${"b".repeat(40)}:not an email`), undefined);
  });
});

describe("isApprover", () => {
  it("allows only listed Slack users", () => {
    assert.equal(isApprover("U1", "U1, U2"), true);
    assert.equal(isApprover("U2", "U1, U2"), true);
    assert.equal(isApprover("U3", "U1, U2"), false);
  });

  it("allows nobody when the list is empty", () => {
    assert.equal(isApprover("U1", ""), false);
    assert.equal(isApprover("", " , "), false);
  });
});
