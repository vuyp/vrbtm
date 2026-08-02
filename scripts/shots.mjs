/**
 * Visual smoke test: captures every major surface in both themes, signed in and
 * signed out. Not part of the app — a development aid.
 *
 *   node scripts/shots.mjs [baseUrl] [outDir]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3210";
const out = process.argv[3] ?? "/tmp/shots";
fs.mkdirSync(out, { recursive: true });

/** Surfaces that need a session. */
const PRIVATE_PAGES = [
  ["home", "/home"],
  ["explore", "/explore"],
  ["profile", "/mira_okonkwo"],
  ["notifications", "/notifications"],
  ["bookmarks", "/bookmarks"],
  ["search", "/search?q=typography"],
  ["settings", "/settings"],
  ["about", "/about"],
];

/** Surfaces a signed-out visitor sees. */
const PUBLIC_PAGES = [
  ["landing", "/"],
  ["login", "/login"],
  ["signup", "/signup"],
];

const executablePath = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch(
  fs.existsSync(executablePath) ? { executablePath } : {},
);

const errors = [];
function watch(page) {
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return page;
}

async function shoot(page, theme, name, path) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.evaluate((t) => {
    localStorage.setItem("verbatim-theme", t);
    document.documentElement.dataset.theme = t;
  }, theme);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${theme}-${name}.png` });
}

// ── Signed out ─────────────────────────────────────────────────────────────
const guest = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const guestPage = watch(await guest.newPage());
for (const theme of ["dark", "light"]) {
  for (const [name, path] of PUBLIC_PAGES) {
    await shoot(guestPage, theme, `out-${name}`, path);
  }
}

// ── Signed in ──────────────────────────────────────────────────────────────
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const page = watch(await context.newPage());

await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.fill('input[name="identifier"]', "mira_okonkwo");
await page.fill('input[name="password"]', "verbatim");
await Promise.all([
  page.waitForURL("**/home", { timeout: 20000 }),
  page.click('button[type="submit"]'),
]);

for (const theme of ["dark", "light"]) {
  for (const [name, path] of PRIVATE_PAGES) {
    await shoot(page, theme, name, path);
  }
}

// A thread page, found from whatever is currently in the feed.
await page.goto(`${base}/home`, { waitUntil: "networkidle" });
const link = await page.getAttribute('a[href*="/status/"]', "href").catch(() => null);
if (link) {
  for (const theme of ["dark", "light"]) {
    await shoot(page, theme, "thread", link);
  }
}

// The composer and the command palette, which only exist as overlays.
await page.goto(`${base}/home`, { waitUntil: "networkidle" });
await page.keyboard.press("n");
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/dark-composer.png` });
await page.keyboard.press("Escape");
await page.waitForTimeout(250);
await page.keyboard.press("/");
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/dark-palette.png` });
await page.keyboard.press("Escape");

// ── Mobile ─────────────────────────────────────────────────────────────────
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  storageState: await context.storageState(),
});
const mobile = watch(await phone.newPage());
for (const [name, path] of [
  ["home", "/home"],
  ["profile", "/mira_okonkwo"],
  ["explore", "/explore"],
  ["notifications", "/notifications"],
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
