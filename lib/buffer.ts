// Posts to the Latina Dev LinkedIn page through Buffer's API (https://developers.buffer.com), so
// welcomes and spotlights go out without anyone posting by hand. LinkedIn only lets approved
// partners post to a page through its own API; Buffer is one.
//
// Tagging people can't be automated. A LinkedIn mention needs the person's member id as Buffer's
// LinkedIn app sees it, LinkedIn gives each app its own ids for the same person, and Buffer's API
// has no way to look a person up. So posts name the member and link their LinkedIn profile, and
// they're scheduled a day ahead so an organizer can add the @mention in Buffer before they go out.
// LinkedIn also only lets a page tag people who follow it.

const apiUrl = "https://api.buffer.com";
const uploadUrl = "https://uploads.buffer.com/uploads";

export interface BufferConfig {
  apiKey: string; // personal API key from https://publish.buffer.com/settings/api
  channelId: string; // the Latina Dev LinkedIn page's Buffer channel
  organizationId?: string; // looked up from the account when not set
}

/** Buffer settings from the environment, or undefined when posting through Buffer isn't set up */
export const bufferConfig = (
  env: Record<string, string | undefined> = process.env
): BufferConfig | undefined =>
  env.BUFFER_API_KEY && env.BUFFER_CHANNEL_ID
    ? {
        apiKey: env.BUFFER_API_KEY,
        channelId: env.BUFFER_CHANNEL_ID,
        organizationId: env.BUFFER_ORGANIZATION_ID || undefined,
      }
    : undefined;

/**
 * When to publish: `delayHours` from `now`, on the hour, so there's time to add tags in Buffer
 * @param offset which post in a batch this is; each one goes out a day after the one before
 */
export const scheduleTime = (now: Date, delayHours = 24, offset = 0) => {
  const due = new Date(now.getTime() + (delayHours + offset * 24) * 3600_000);
  if (due.getUTCMinutes() || due.getUTCSeconds() || due.getUTCMilliseconds()) {
    due.setUTCHours(due.getUTCHours() + 1, 0, 0, 0);
  }
  return due;
};

export const createPostMutation = `mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess {
      post {
        id
        dueAt
      }
    }
    ... on MutationError {
      message
    }
  }
}`;

/** The createPost input for a post scheduled on the LinkedIn page */
export const createPostInput = ({
  channelId,
  text,
  dueAt,
  image,
}: {
  channelId: string;
  text: string;
  dueAt: Date;
  image?: { id: string; altText: string };
}) => ({
  channelId,
  text,
  schedulingType: "automatic",
  mode: "customScheduled",
  dueAt: dueAt.toISOString(),
  ...(image ? { assets: [{ image: { id: image.id, metadata: { altText: image.altText } } }] } : {}),
});

const graphql = async <T>(
  config: BufferConfig,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> => {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const result = (await response.json().catch(() => ({}))) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (!response.ok || result.errors?.length || !result.data) {
    const detail = result.errors?.map((error) => error.message).join("; ") || response.statusText;
    throw new Error(`Buffer API request failed (${response.status}): ${detail}`);
  }
  return result.data;
};

const organizationId = async (config: BufferConfig) => {
  if (config.organizationId) return config.organizationId;
  const data = await graphql<{ account: { organizations: { id: string }[] } }>(
    config,
    "query { account { organizations { id } } }"
  );
  const [organization] = data.account.organizations;
  if (!organization) throw new Error("The Buffer account has no organization");
  return organization.id;
};

/** tus metadata: comma-separated "key base64(value)" pairs */
export const uploadMetadata = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([key, value]) => `${key} ${Buffer.from(value).toString("base64")}`)
    .join(",");

/** Upload an image to Buffer's media hosting, returning its asset id */
export const uploadImage = async (config: BufferConfig, file: Uint8Array, filename: string) => {
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Tus-Resumable": "1.0.0",
      "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(file.byteLength),
      "Upload-Metadata": uploadMetadata({
        filename,
        organizationId: await organizationId(config),
      }),
    },
    body: new Uint8Array(file),
  });
  const result = (await response.json().catch(() => ({}))) as { id?: string; status?: string };
  if (!response.ok || !result.id || result.status !== "ready") {
    throw new Error(
      `Buffer image upload failed (${response.status}): ${JSON.stringify(result).slice(0, 300)}`
    );
  }
  return result.id;
};

/** Schedule a post on the LinkedIn page, with an optional image */
export const schedulePost = async (
  config: BufferConfig,
  post: {
    text: string;
    dueAt: Date;
    image?: { file: Uint8Array; filename: string; altText: string };
  }
) => {
  const image = post.image
    ? {
        id: await uploadImage(config, post.image.file, post.image.filename),
        altText: post.image.altText,
      }
    : undefined;
  const data = await graphql<{
    createPost: { post?: { id: string; dueAt: string }; message?: string };
  }>(config, createPostMutation, {
    input: createPostInput({
      channelId: config.channelId,
      text: post.text,
      dueAt: post.dueAt,
      image,
    }),
  });
  if (!data.createPost.post) {
    throw new Error(
      `Buffer didn't schedule the post: ${data.createPost.message ?? "no reason given"}`
    );
  }
  return data.createPost.post;
};
