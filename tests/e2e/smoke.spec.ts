import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  "/",
  "/members",
  "/members/frances-coronel",
  "/resources/ergs",
  "/find-support",
  "/questions",
  "/add-member",
  "/profile",
  "/privacy",
  "/built-with",
  "/survey",
  "/writing",
  "/use-with-ai",
];

for (const path of pages) {
  test(`${path} loads without serious accessibility issues`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    // List each failing element so CI logs show exactly what to fix
    const problems = serious.flatMap((v) =>
      v.nodes.map((node) => `${v.id}: ${node.target.join(" ")}\n${node.failureSummary}`)
    );
    expect(problems).toEqual([]);
  });
}

test("member feed lists every profile", async ({ request }) => {
  const response = await request.get("/members.json");
  expect(response.ok()).toBe(true);
  const body = await response.json();
  const members = Array.isArray(body) ? body : body.members;
  expect(members.length).toBeGreaterThan(0);
});

test("member writing has an RSS feed and a JSON feed", async ({ request }) => {
  const rss = await request.get("/writing.xml");
  expect(rss.ok()).toBe(true);
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  expect(await rss.text()).toContain('<atom:link href="https://latina.dev/writing.xml"');

  const json = await request.get("/writing.json");
  expect(json.ok()).toBe(true);
  const body = await json.json();
  expect(body.count).toBe(body.posts.length);
});

test("find support shows results for the chosen stage and need", async ({ page }) => {
  await page.goto("/find-support");
  await page.getByLabel("Working as an engineer").check();
  await page.getByLabel("A job", { exact: true }).check();
  await expect(page.getByRole("heading", { level: 2, name: /A job for when/ })).toBeVisible();
  await expect(page).toHaveURL(/stage=working&need=job/);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("use with AI page copies the MCP address", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/use-with-ai");
  // Retry the click: a click that lands before React hydrates the button does nothing
  await expect(async () => {
    await page.getByRole("button", { name: "Copy MCP server address" }).click();
    await expect(page.getByRole("status").getByText("MCP server address copied")).toBeAttached({
      timeout: 1000,
    });
  }).toPass();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://latina.dev/mcp");
});

test("use with AI page has no serious accessibility issues on a phone", async ({ page }) => {
  // The code samples scroll sideways only at phone widths
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/use-with-ai");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});
