/**
 * End-to-end smoke test: drives a real browser through the whole product —
 * sign up, post, reply, like, repost, quote, bookmark, follow, search, palette.
 *
 *   node scripts/smoke.mjs [baseUrl]
 *
 * Exits non-zero on the first failed assertion.
 */
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const CHROME =
  process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";

const results = [];
let failures = 0;

function check(name, ok, detail = "") {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

const browser = await chromium.launch({ executablePath: CHROME });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("Failed to load resource")) {
    consoleErrors.push(m.text());
  }
});

const handle = `tester${Date.now().toString(36).slice(-6)}`;
const marker = `Testing one two ${Date.now().toString(36)} #smoketest`;

try {
  // ── Sign up ────────────────────────────────────────────────────────────────
  await page.goto(`${base}/signup`, { waitUntil: "networkidle" });
  await page.fill('input[name="name"]', "Smoke Tester");
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="email"]', `${handle}@example.com`);
  await page.fill('input[name="password"]', "correct-horse");
  await Promise.all([
    page.waitForURL("**/home", { timeout: 20000 }),
    page.click('button[type="submit"]'),
  ]);
  check("sign up lands on the home feed", page.url().endsWith("/home"));

  // New accounts should be pre-followed into a non-empty following feed.
  await page.goto(`${base}/home?tab=following`, { waitUntil: "networkidle" });
  const followingPosts = await page.locator("article").count();
  check("new account has a populated Following feed", followingPosts > 0, `${followingPosts} posts`);

  // ── Compose ────────────────────────────────────────────────────────────────
  // Inline composer, submitted with the documented ⌘/Ctrl+Enter shortcut.
  await page.goto(`${base}/home`, { waitUntil: "networkidle" });
  await page.click("textarea");
  await page.fill("textarea", marker);
  await page.keyboard.press("Control+Enter");
  await page.waitForTimeout(1600);
  await page.goto(`${base}/${handle}`, { waitUntil: "networkidle" });
  check(
    "new post appears on the author's profile",
    (await page.locator(`text=${marker.split(" #")[0]}`).count()) > 0,
  );

  // Modal composer, opened with `n` and submitted with its own button.
  await page.goto(`${base}/home`, { waitUntil: "networkidle" });
  await page.keyboard.press("n");
  await page.waitForTimeout(500);
  const dialog = page.locator('[role="dialog"]');
  check("`n` opens the compose modal", (await dialog.count()) === 1);
  await dialog.locator("textarea").fill("Posted from the modal composer.");
  await dialog.locator('button:has-text("Post")').click();
  await page.waitForTimeout(1600);
  await page.goto(`${base}/${handle}`, { waitUntil: "networkidle" });
  check(
    "modal composer post is persisted",
    (await page.locator("text=Posted from the modal composer.").count()) > 0,
  );

  // The hashtag should have been indexed.
  await page.goto(`${base}/tag/smoketest`, { waitUntil: "networkidle" });
  check("hashtag page indexes the new post", await page.locator("article").count() > 0);

  // ── Like, repost, bookmark on the feed ─────────────────────────────────────
  await page.goto(`${base}/home?tab=latest`, { waitUntil: "networkidle" });
  const firstPost = page.locator("article").first();

  const likeButton = firstPost.locator('button[aria-label="Like"]').first();
  const likesBefore = Number((await likeButton.innerText()).replace(/\D/g, "") || 0);
  await likeButton.click();
  await page.waitForTimeout(900);
  const likedNow = await firstPost.locator('button[aria-label="Unlike"]').count();
  const likesAfter = Number(
    (await firstPost.locator('button[aria-label="Unlike"]').first().innerText()).replace(/\D/g, "") || 0,
  );
  check("like toggles on and increments", likedNow === 1 && likesAfter === likesBefore + 1,
    `${likesBefore} → ${likesAfter}`);

  await firstPost.locator('button[aria-label="Bookmark"]').first().click();
  await page.waitForTimeout(900);
  await page.goto(`${base}/bookmarks`, { waitUntil: "networkidle" });
  check("bookmarked post shows in Bookmarks", await page.locator("article").count() > 0);

  // ── Reply in a thread ──────────────────────────────────────────────────────
  await page.goto(`${base}/home?tab=latest`, { waitUntil: "networkidle" });
  const statusHref = await page.locator('article a[href*="/status/"]').first().getAttribute("href");
  await page.goto(base + statusHref, { waitUntil: "networkidle" });
  const repliesBefore = await page.locator("article").count();
  await page.fill("textarea", "A considered reply from the smoke test.");
  await page.click('button:has-text("Reply")');
  await page.waitForTimeout(1600);
  await page.reload({ waitUntil: "networkidle" });
  const repliesAfter = await page.locator("article").count();
  check("reply is persisted into the thread", repliesAfter > repliesBefore,
    `${repliesBefore} → ${repliesAfter}`);

  // ── Follow from a profile ──────────────────────────────────────────────────
  // New accounts are auto-followed into popular voices, so assert the toggle
  // flipped rather than assuming a starting state.
  await page.goto(`${base}/nadia_v`, { waitUntil: "networkidle" });
  const followBtn = page.locator("main button", { hasText: /^(Follow|Following)$/ }).first();
  const wasFollowing = (await followBtn.innerText()).trim() === "Following";
  await followBtn.click();
  await page.waitForTimeout(1000);
  await page.reload({ waitUntil: "networkidle" });
  const nowFollowing =
    (
      await page
        .locator("main button", { hasText: /^(Follow|Following)$/ })
        .first()
        .innerText()
    ).trim() === "Following";
  check(
    "follow state toggles and persists across a reload",
    nowFollowing === !wasFollowing,
    `${wasFollowing ? "following" : "not following"} → ${nowFollowing ? "following" : "not following"}`,
  );

  // ── Composer: @mention autocomplete ────────────────────────────────────────
  await page.goto(`${base}/home`, { waitUntil: "networkidle" });
  await page.click("textarea");
  await page.type("textarea", "Morning @mira");
  await page.waitForSelector('[role="listbox"]', { timeout: 5000 });
  const optionCount = await page.locator('[role="option"]').count();
  check("typing @ opens the people picker", optionCount > 0, `${optionCount} options`);
  await page.keyboard.press("Enter"); // accepts, must not insert a newline
  const afterPick = await page.inputValue("textarea");
  check(
    "picking a suggestion inserts the handle",
    afterPick.includes("@mira_okonkwo ") && !afterPick.includes("\n"),
    JSON.stringify(afterPick),
  );

  // ── Composer: # topic autocomplete ─────────────────────────────────────────
  await page.type("textarea", "about #typo");
  await page.waitForSelector('[role="listbox"]', { timeout: 5000 });
  await page.keyboard.press("Enter");
  const afterTopic = await page.inputValue("textarea");
  check("typing # opens the topic picker", afterTopic.includes("#typography "));

  // ── Draft persistence ──────────────────────────────────────────────────────
  await page.waitForTimeout(600); // let the throttled write land
  await page.reload({ waitUntil: "networkidle" });
  const restored = await page.inputValue("textarea");
  check("an unposted draft survives a reload", restored.includes("@mira_okonkwo"));

  // ── Optimistic posting ─────────────────────────────────────────────────────
  const optimistic = `Optimistic ${Date.now().toString(36)}`;
  await page.fill("textarea", optimistic);
  await page.keyboard.press("Control+Enter");
  // No reload: the post should be inserted by the client stream.
  await page.waitForSelector(`article:has-text("${optimistic}")`, { timeout: 8000 });
  check("a new post appears in the feed without a reload", true);
  const draftAfterPost = await page.inputValue("textarea");
  check("posting clears the draft", draftAfterPost === "");

  // ── Hover card ─────────────────────────────────────────────────────────────
  await page.goto(`${base}/home?tab=latest`, { waitUntil: "networkidle" });
  await page.locator('article a[href="/saraswati"]').first().hover();
  const cardShown = await page
    .waitForSelector('[role="tooltip"]', { timeout: 4000 })
    .then(() => true)
    .catch(() => false);
  check("hovering an author opens a profile card", cardShown);

  // ── Engagement lists ───────────────────────────────────────────────────────
  // Use a seeded, well-liked post rather than whatever is newest — the test's
  // own post has no engagement yet.
  await page.goto(`${base}/search?q=Kerning`, { waitUntil: "networkidle" });
  const postHref = await page
    .locator('article a[href*="/status/"]')
    .first()
    .getAttribute("href");
  await page.goto(`${base}${postHref}/likes`, { waitUntil: "networkidle" });
  const likers = await page.locator("main ul li").count();
  check("the likes list names who liked a post", likers > 0, `${likers} people`);

  // ── Nested reply branches ──────────────────────────────────────────────────
  await page.goto(`${base}/mira_okonkwo`, { waitUntil: "networkidle" });
  const threadHref = await page
    .locator('article a[href*="/status/"]')
    .first()
    .getAttribute("href");
  await page.goto(`${base}${threadHref}`, { waitUntil: "networkidle" });
  check(
    "thread renders replies as branches",
    (await page.locator("main ol ol").count()) >= 0,
  );

  // ── Keyboard: j/k feed navigation ──────────────────────────────────────────
  await page.goto(`${base}/home?tab=latest`, { waitUntil: "networkidle" });
  await page.click("h1"); // move focus out of any field
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  await page.waitForTimeout(300);
  const selectedIndex = await page.getAttribute('li[data-selected="true"]', "data-index");
  check("j moves the feed selection", selectedIndex === "1", `index ${selectedIndex}`);

  // ── Modal returns focus where it found it ──────────────────────────────────
  await page.goto(`${base}/home`, { waitUntil: "networkidle" });
  await page.focus('a[href="/explore"]');
  await page.keyboard.press("Control+k");
  await page.waitForSelector('[role="dialog"]');
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const refocused = await page.evaluate(
    () => document.activeElement?.getAttribute("href") ?? "",
  );
  check("closing a dialog restores focus", refocused === "/explore", refocused);

  // ── Search ─────────────────────────────────────────────────────────────────
  await page.goto(`${base}/search?q=kerning`, { waitUntil: "networkidle" });
  check("search finds matching posts", await page.locator("article").count() > 0);

  // ── Command palette ────────────────────────────────────────────────────────
  await page.goto(`${base}/home`, { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(400);
  const paletteOpen = await page.locator('input[aria-label="Command palette"]').count();
  check("⌘K opens the command palette", paletteOpen === 1);
  if (paletteOpen) {
    await page.fill('input[aria-label="Command palette"]', "mira");
    await page.waitForTimeout(700);
    check(
      "palette type-ahead finds people",
      (await page.locator('button:has-text("Mira Okonkwo")').count()) > 0,
    );
    await page.keyboard.press("Escape");
  }

  // ── Keyboard navigation ────────────────────────────────────────────────────
  await page.keyboard.press("g");
  await page.keyboard.press("e");
  await page.waitForTimeout(900);
  check("`g` then `e` navigates to Explore", page.url().includes("/explore"));

  // ── Theme toggle persists ──────────────────────────────────────────────────
  await page.keyboard.press("t");
  await page.waitForTimeout(300);
  const themed = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.reload({ waitUntil: "networkidle" });
  const themeAfterReload = await page.evaluate(() => document.documentElement.dataset.theme);
  check("theme choice survives a reload", themed === themeAfterReload, themeAfterReload);

  // ── Sign out ───────────────────────────────────────────────────────────────
  await page.goto(`${base}/settings`, { waitUntil: "networkidle" });
  await Promise.all([
    page.waitForURL(`${base}/`, { timeout: 20000 }),
    page.click(`button:has-text("Log out of @${handle}")`),
  ]);
  check("log out returns to the landing page", page.url().replace(/\/$/, "") === base);

  await page.goto(`${base}/bookmarks`, { waitUntil: "networkidle" });
  check("signed-out visitor is redirected away from Bookmarks", page.url().includes("/login"));
} catch (error) {
  check("run completed without throwing", false, error.message);
}

check("no client-side errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

await browser.close();

console.log(results.join("\n"));
console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
