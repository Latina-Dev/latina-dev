import { readFileSync } from "fs";
import { chromium } from "@playwright/test";

// Shared pieces for the LinkedIn share images of the monthly post, weekly spotlight and member
// welcomes.
// 1200×627 is LinkedIn's size for a shared image.

export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const dataUri = (path: string, type: string) =>
  `data:${type};base64,${readFileSync(path).toString("base64")}`;

/** A member's photo as a data URI, or undefined if they don't have one yet */
export const memberPhoto = (slug: string) => {
  try {
    return dataUri(`public/img/members/${slug}.jpg`, "image/jpeg");
  } catch {
    return undefined;
  }
};

/** The site's Latina font at the weights the images use */
export const fontFaces = () =>
  (
    [
      [500, "Latina-Medium"],
      [700, "Latina-Bold"],
      [900, "Latina-Heavy"],
    ] as const
  )
    .map(
      ([weight, file]) =>
        `@font-face { font-family: Latina; font-weight: ${weight}; src: url(${dataUri(`public/fonts/${file}.woff2`, "font/woff2")}); }`
    )
    .join("\n");

export const owlMark = () => dataUri("public/img/logos/owl-mark-white.svg", "image/svg+xml");

/** Screenshot a 1200×627 HTML page to `path` */
export const renderShareImage = async (html: string, path: string) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 627 } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path });
  } finally {
    await browser.close();
  }
};

/** A member card: photo, name and details under a kicker like "Latina Dev of the Week" */
export const memberCardHtml = (
  member: {
    name: string;
    slug: string;
    affiliation?: string;
    countries?: string[];
    location?: string;
  },
  kicker: string
) => {
  const photo = memberPhoto(member.slug);
  const details = [
    member.affiliation,
    member.countries?.length ? `Roots in ${member.countries.join(" · ")}` : undefined,
    member.location ? `Based in ${member.location}` : undefined,
  ].filter(Boolean) as string[];
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
${fontFaces()}
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 627px; background: #9e0001; color: #fff; font-family: Latina, sans-serif;
  padding: 64px 72px; display: flex; gap: 64px; align-items: center; }
.photo { flex: none; width: 400px; height: 400px; border-radius: 50%; border: 8px solid #fff;
  object-fit: cover; background: #fff; }
main { display: flex; flex-direction: column; justify-content: space-between; height: 100%; min-width: 0; }
header { display: flex; align-items: center; gap: 20px; font-weight: 900; font-size: 34px; letter-spacing: 1px; }
header img { height: 64px; }
.kicker { font-weight: 700; font-size: 30px; letter-spacing: 2px; text-transform: uppercase; opacity: .92; }
h1 { font-weight: 900; font-size: 84px; line-height: 1; margin-top: 12px; }
.details { font-weight: 500; font-size: 30px; margin-top: 6px; line-height: 1.3; }
h1 + .details { margin-top: 20px; }
footer { font-weight: 500; font-size: 26px; opacity: .92; }
</style></head><body>
${photo ? `<img class="photo" src="${photo}" alt="">` : ""}
<main>
  <header><img src="${owlMark()}" alt="">LATINA DEV</header>
  <div>
    <p class="kicker">${escapeHtml(kicker)}</p>
    <h1>${escapeHtml(member.name)}</h1>
    ${details.map((line) => `<p class="details">${escapeHtml(line)}</p>`).join("")}
  </div>
  <footer>latina.dev/members/${member.slug}</footer>
</main>
</body></html>`;
};
