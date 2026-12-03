// B2 living studio, the arbitrary-phase scroll hand-off, the sketch-to-3D review opening and the new case studies.
const { test, expect } = require("@playwright/test");

const site = page => page.getByTestId("code-to-experience");
const video = page => page.getByTestId("living-studio");
const waitForDirector = page => page.locator("[data-testid=code-to-experience]").and(page.locator("[data-director]")).waitFor({ state: "attached", timeout: 15000 });
async function scrollToProgress(page, t) {
  await page.evaluate(progress => {
    const sections = Array.from(document.querySelectorAll("[data-cte-step]"));
    const tops = sections.map(s => window.scrollY + s.getBoundingClientRect().top);
    const i = Math.min(sections.length - 2, Math.floor(progress));
    window.scrollTo({ top: Math.round(tops[i] + (progress - i) * (tops[i + 1] - tops[i])), behavior: "instant" });
  }, t);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const opacity = locator => locator.evaluate(el => Number(getComputedStyle(el).opacity));
// Headless WebKit on Windows has no reliable media pipeline; there the poster is the verified fallback.
const playable = browserName => browserName !== "webkit";

test("the living studio moves without scrolling, loops, pauses and suspends while the page is hidden", async ({ page, browserName }) => {
  const films = [];
  page.on("request", r => { if (/\/cinematic\/.+\.webp/.test(r.url())) films.push(r.url()); });
  await page.goto("/");
  await waitForDirector(page);
  await expect(page.locator(".cte-photo img")).toHaveAttribute("src", /living-studio-poster-1086x1448\.webp$/);
  if (!playable(browserName)) {
    await expect(site(page)).toHaveAttribute("data-studio", /poster|loading|playing/);
    await expect(page.locator(".cte-photo img")).toBeVisible();
    return;
  }
  await expect(site(page)).toHaveAttribute("data-studio", "playing", { timeout: 20000 });
  const progress = await site(page).getAttribute("data-progress");
  const start = await video(page).evaluate(v => v.currentTime);
  await expect.poll(() => video(page).evaluate(v => v.currentTime)).toBeGreaterThan(start + 0.5);
  expect(await video(page).evaluate(v => ({ loop: v.loop, muted: v.muted, variant: /1086x1448|720x960/.test(v.currentSrc) }))).toEqual({ loop: true, muted: true, variant: true });
  expect(await opacity(video(page))).toBe(1);
  // Seamless loop: from the last half-second it wraps to the start and keeps playing.
  await video(page).evaluate(v => { v.currentTime = 15.6; });
  await expect.poll(() => video(page).evaluate(v => v.currentTime < 3 && !v.paused), { timeout: 8000 }).toBe(true);
  // Ambient motion never moves the story.
  await expect(site(page)).toHaveAttribute("data-progress", progress);
  await page.getByRole("button", { name: "Pause Motion", exact: true }).click();
  await expect.poll(() => video(page).evaluate(v => v.paused)).toBe(true);
  const frozen = await video(page).evaluate(v => v.currentTime);
  await page.waitForTimeout(300);
  expect(await video(page).evaluate(v => v.currentTime)).toBe(frozen);
  await page.getByRole("button", { name: "Resume Motion", exact: true }).click();
  await expect.poll(() => video(page).evaluate(v => !v.paused)).toBe(true);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect.poll(() => video(page).evaluate(v => v.paused)).toBe(true);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
  await expect.poll(() => video(page).evaluate(v => !v.paused)).toBe(true);
  expect(films).toEqual([]);
});

test("the room keeps living under the zoom while the loop's own screen hands over to the live editor, both ways", async ({ page, browserName }) => {
  test.skip(!playable(browserName), "media playback unavailable in this engine; the poster path is covered above");
  await page.goto("/");
  await waitForDirector(page);
  await expect(site(page)).toHaveAttribute("data-studio", "playing", { timeout: 20000 });
  // Mid-loop, while the terminal is open on the screen.
  await video(page).evaluate(v => { v.currentTime = 7.3; });
  await expect.poll(() => video(page).evaluate(v => v.currentTime > 7.3)).toBe(true);
  const hole = () => video(page).evaluate(v => (getComputedStyle(v).maskImage || getComputedStyle(v).webkitMaskImage || "").match(/fill-opacity%3D'([\d.]+)'/)?.[1] ?? "none");
  // An intermediate camera position in the zoom: the photograph is still on screen and its room keeps moving...
  await scrollToProgress(page, 0.3);
  await expect(site(page)).toHaveAttribute("data-studio-live", "true");
  expect(await opacity(video(page))).toBe(1);
  await expect.poll(() => video(page).evaluate(v => !v.paused), { timeout: 8000 }).toBe(true);
  const t0 = await video(page).evaluate(v => v.currentTime);
  await expect.poll(() => video(page).evaluate(v => v.currentTime)).toBeGreaterThan(t0 + 0.3);
  // ...while its screen has fully handed over (the poster's rest state under the live editor).
  expect(await hole()).toBe("0.00");
  expect(await opacity(page.locator(".cte-screen"))).toBeGreaterThan(0.2);
  expect(await page.locator(".cte-photo img").evaluate(img => img.currentSrc)).toMatch(/living-studio-poster-(1086x1448|720x960)\.webp$/);
  // Part-way through the hand-over the loop's screen is partly visible.
  await scrollToProgress(page, 0.025);
  const mid = Number(await hole());
  expect(mid).toBeGreaterThan(0.05);
  expect(mid).toBeLessThan(0.95);
  // Once the photograph has gone, the loop stops; rewinding restores the whole loop, screen included.
  await scrollToProgress(page, 0.9);
  await expect(site(page)).toHaveAttribute("data-studio-live", "false");
  await expect.poll(() => video(page).evaluate(v => v.paused)).toBe(true);
  await scrollToProgress(page, 0);
  await expect(site(page)).toHaveAttribute("data-studio-live", "true");
  await expect.poll(() => video(page).evaluate(v => !v.paused)).toBe(true);
  expect(await hole()).toBe("none");
});

test("the rejected sketch-to-3D opening is not part of the site, even when its old URL is used", async ({ page }) => {
  const art = [];
  page.on("request", r => { if (/\/cinematic\/art\//.test(r.url())) art.push(r.url()); });
  for (const url of ["/", "/?opening=sketch"]) {
    await page.goto(url);
    await waitForDirector(page);
    await scrollToProgress(page, 0.5);
    await page.waitForTimeout(400);
    await expect(page.locator("[data-testid=cte-sequence-art], select[aria-label='Opening film']")).toHaveCount(0);
    await expect(page.locator(".cte-photo")).toHaveCSS("visibility", "visible");
  }
  expect(art).toEqual([]);
});

test("ResearchAI and Issue Tracker case studies keep their evidence boundaries", async ({ page }) => {
  for (const [slug, title, texts] of [
    ["researchai", "ResearchAI — Smart AI-driven Personal Research Assistant", ["Dr Robert Free", "106 passing unit tests", "11 PostgreSQL integration cases were skipped", "No independently verified public deployment is claimed"]],
    ["issue-tracker", "Issue Tracker API", ["ASP.NET Core 8", "52 of them HTTP integration tests running against in-memory SQLite", "not SQL Server integration tests"]],
  ]) {
    const response = await page.goto(`/work/${slug}`);
    expect(response.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(title);
    for (const text of texts) await expect(page.locator("main")).toContainText(text);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://prathmesh-portfolio.vercel.app/work/${slug}`);
  }
  await page.getByRole("link", { name: "Back to selected work" }).click();
  await expect(page).toHaveURL(/\/#work$/);
});
