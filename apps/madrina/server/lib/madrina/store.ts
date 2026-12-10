// In-memory state for the synthetic demo profile. This resets when the server restarts.
// Weekly check-in opt-ins and check-in threads are saved for real in ./subscribers.ts.
import winsSeed from "../../../data/wins-seed.json";

export type Win = {
  raw: string;
  bullet: string;
  competency: string;
  at: string;
  /** True for the synthetic demo seed in data/wins-seed.json. */
  _synthetic?: boolean;
};

/** Synthetic seed wins, by profile. Everyone sees these: they are demo data. */
const seedWins = new Map<string, Win[]>();
/** Wins a real person logged, by Slack user ID. Only that person sees them. */
const userWins = new Map<string, Win[]>();

// A month of synthetic wins for Ana so the brag-doc export has something to show.
// MADRINA_SEED_WINS=0 starts with an empty store instead.
if (process.env.MADRINA_SEED_WINS !== "0") {
  seedWins.set(
    winsSeed.profile_id,
    winsSeed.wins.map((w) => ({ ...w })),
  );
}

/** The profile's synthetic wins, plus the wins this Slack user logged (when one is given). */
export const listWins = (profileId: string, userId?: string): Win[] => [
  ...(seedWins.get(profileId) ?? []),
  ...((userId && userWins.get(userId)) || []),
];

/** True when this member has logged wins of their own, which only they should see. */
export const hasLoggedWins = (userId: string) =>
  (userWins.get(userId)?.length ?? 0) > 0;

export const addWin = (userId: string, win: Win) => {
  userWins.set(userId, [...(userWins.get(userId) ?? []), win]);
};

/**
 * Who is Ana in the demo workspace. Locally, the first Slack user who uses Madrina is
 * treated as Ana and it stays fixed after that. On Vercel that guess is off, because
 * each instance and restart could pick a different person, which would let a second
 * member redirect Ana's glue-work flags. There the recipient comes only from
 * MADRINA_DEMO_USER_ID, so set it for any deployment.
 */
const isDeployed = Boolean(process.env.VERCEL);
let demoUser: string | undefined;
let warned = false;
export const rememberDemoUser = (userId: string) => {
  if (isDeployed) {
    if (!process.env.MADRINA_DEMO_USER_ID && !warned) {
      warned = true;
      console.warn(
        "MADRINA_DEMO_USER_ID is not set, so Ana's glue-work flags go to the seed workspace owner. Set it to the Slack member who should play Ana.",
      );
    }
    return;
  }
  demoUser ??= userId;
};
export const getDemoUser = () =>
  process.env.MADRINA_DEMO_USER_ID ?? (isDeployed ? undefined : demoUser);

/** Which shelf card each user is looking at in App Home. */
const shelfCursor = new Map<string, number>();
export const getShelfCursor = (userId: string) => shelfCursor.get(userId) ?? 0;
export const nextShelfCursor = (userId: string) =>
  shelfCursor.set(userId, getShelfCursor(userId) + 1);
