/**
 * Visual smoke test: signs in as a seeded account and captures every major
 * surface in both themes. Not part of the app — a development aid.
 *
 *   node scripts/shots.mjs [baseUrl] [outDir]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3210";
const out = process.argv[3] ?? "/tmp/shots";
fs.mkdirSync(out, { recursive: true });

const PAGES = [
  ["landing", "/"],
  ["login", "/login"],
  ["signup", "/signup"],
  ["home", "/home"],
  ["home-topics", "/home?tab=topics"],
  ["explore", "/explore"],
  ["topic", "/tag/typography"],
  ["profile", "/mira_okonkwo"],
  ["notifications", "/notifications"],
  ["bookmarks", "/bookmarks"],
  ["search", "/search?q=typography"],
  ["settings", "/settings"],
  ["settings-reading", "/settings?tab=reading"],
  ["settings-privacy", "/settings?tab=privacy"],
  ["about", "/about"],
];

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1194/chrome-linux/chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

// Sign in through the real form so the screenshots show a logged-in session.
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.fill('input[name="identifier"]', "mira_okonkwo");
await page.fill('input[name="password"]', "verbatim");
await Promise.all([
  page.waitForURL("**/home", { timeout: 20000 }),
  page.click('button[type="submit"]'),
]);

for (const theme of ["dark", "light"]) {
  await page.evaluate((t) => {
    localStorage.setItem("verbatim-theme", t);
    document.documentElement.dataset.theme = t;
  }, theme);

  for (const [name, path] of PAGES) {
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/${theme}-${name}.png` });
  }
}

// A thread page, found from whatever is currently in the feed.
await page.goto(`${base}/home`, { waitUntil: "networkidle" });
const link = await page.getAttribute('a[href*="/status/"]', "href").catch(() => null);
if (link) {
  await page.goto(`${base}${link}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${out}/light-thread.png` });
}

// Mobile.
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  storageState: await context.storageState(),
});
const mobile = await phone.newPage();
for (const [name, path] of [
  ["home", "/home"],
  ["profile", "/mira_okonkwo"],
]) {
  await mobile.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await mobile.waitForTimeout(300);
  await mobile.screenshot({ path: `${out}/mobile-${name}.png` });
}

await browser.close();

if (errors.length) {
  console.log("Client errors detected:");
  for (const e of [...new Set(errors)]) console.log(" -", e);
} else {
  console.log("No client-side errors.");
}
console.log(`Screenshots written to ${out}`);
