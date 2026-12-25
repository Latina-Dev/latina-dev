import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bufferConfig, createPostInput, scheduleTime, uploadMetadata } from "@/lib/buffer";

describe("bufferConfig", () => {
  it("is off until both the API key and the channel are set", () => {
    assert.equal(bufferConfig({}), undefined);
    assert.equal(bufferConfig({ BUFFER_API_KEY: "key" }), undefined);
    assert.equal(bufferConfig({ BUFFER_API_KEY: "key", BUFFER_CHANNEL_ID: "" }), undefined);
    assert.deepEqual(bufferConfig({ BUFFER_API_KEY: "key", BUFFER_CHANNEL_ID: "chan" }), {
      apiKey: "key",
      channelId: "chan",
      organizationId: undefined,
    });
  });
});

describe("scheduleTime", () => {
  it("goes out a day later, on the next hour, with each post in a batch a day apart", () => {
    const now = new Date("2026-12-14T15:04:30Z");
    assert.equal(scheduleTime(now).toISOString(), "2026-12-15T16:00:00.000Z");
    assert.equal(scheduleTime(now, 24, 2).toISOString(), "2026-12-17T16:00:00.000Z");
    assert.equal(
      scheduleTime(new Date("2026-12-14T15:00:00Z"), 2).toISOString(),
      "2026-12-14T17:00:00.000Z"
    );
  });
});

describe("createPostInput", () => {
  it("schedules an automatic post at a set time, with the image and its alt text", () => {
    const dueAt = new Date("2026-12-15T16:00:00Z");
    assert.deepEqual(
      createPostInput({
        channelId: "chan",
        text: "Hi",
        dueAt,
        image: { id: "asset", altText: "Ana" },
      }),
      {
        channelId: "chan",
        text: "Hi",
        schedulingType: "automatic",
        mode: "customScheduled",
        dueAt: "2026-12-15T16:00:00.000Z",
        assets: [{ image: { id: "asset", metadata: { altText: "Ana" } } }],
      }
    );
    assert.equal("assets" in createPostInput({ channelId: "c", text: "t", dueAt }), false);
  });
});

describe("uploadMetadata", () => {
  it("base64-encodes each value for the tus Upload-Metadata header", () => {
    assert.equal(
      uploadMetadata({ filename: "a.png", organizationId: "org" }),
      "filename YS5wbmc=,organizationId b3Jn"
    );
  });
});
