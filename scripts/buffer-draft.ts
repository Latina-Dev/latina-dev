import { readFileSync, statSync } from "fs";
import { basename } from "path";

// Saves the monthly post (monthly-post/post.txt and share-image.png, from scripts/monthly-post.ts)
// as a draft in each Buffer channel listed in BUFFER_CHANNEL_IDS. Nothing is published: each draft
// waits in Buffer for review. Needs BUFFER_API_KEY (a personal key with the posts:write,
// assets:write and assets:read scopes) and BUFFER_ORGANIZATION_ID.
// API docs: https://developers.buffer.com

const outDir = "monthly-post";
const apiUrl = "https://api.buffer.com";
const uploadUrl = "https://uploads.buffer.com/uploads";

const env = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const base64 = (text: string) => Buffer.from(text).toString("base64");

/** Uploads a file to Buffer in one request and returns its asset ID */
const uploadAsset = async (path: string, apiKey: string, organizationId: string) => {
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Tus-Resumable": "1.0.0",
      "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(statSync(path).size),
      "Upload-Metadata": `filename ${base64(basename(path))},organizationId ${base64(organizationId)}`,
    },
    body: readFileSync(path),
  });
  if (response.status !== 201) {
    throw new Error(`image upload failed: ${response.status} ${await response.text()}`);
  }
  const asset = (await response.json()) as { id: string };
  return asset.id;
};

const createDraftMutation = `
mutation CreateDraft($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess { post { id } }
    ... on MutationError { message }
  }
}`;

/** Saves a draft post with the image in one channel and returns the post ID */
const createDraft = async (
  apiKey: string,
  channelId: string,
  text: string,
  imageId: string,
  altText: string
) => {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: createDraftMutation,
      variables: {
        input: {
          channelId,
          text,
          schedulingType: "automatic",
          mode: "addToQueue",
          saveToDraft: true,
          assets: [{ image: { id: imageId, metadata: { altText } } }],
        },
      },
    }),
  });
  const result = (await response.json()) as {
    data?: { createPost?: { post?: { id: string }; message?: string } };
    errors?: { message: string }[];
  };
  const created = result.data?.createPost;
  if (!response.ok || result.errors?.length || !created?.post) {
    const reason =
      created?.message || result.errors?.map((e) => e.message).join("; ") || response.status;
    throw new Error(`draft for channel ${channelId} failed: ${reason}`);
  }
  return created.post.id;
};

async function main() {
  const apiKey = env("BUFFER_API_KEY");
  const organizationId = env("BUFFER_ORGANIZATION_ID");
  const channelIds = env("BUFFER_CHANNEL_IDS")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const text = readFileSync(`${outDir}/post.txt`, "utf8").trim();
  const title = text.split("\n")[0];
  const imageId = await uploadAsset(`${outDir}/share-image.png`, apiKey, organizationId);

  let failed = false;
  for (const channelId of channelIds) {
    try {
      const postId = await createDraft(apiKey, channelId, text, imageId, title);
      console.log(`Saved Buffer draft ${postId} in channel ${channelId}`);
    } catch (error) {
      // Keep going, so one bad channel doesn't stop the others
      console.error(error instanceof Error ? error.message : error);
      failed = true;
    }
  }
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
