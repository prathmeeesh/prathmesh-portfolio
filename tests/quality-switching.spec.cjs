// V5.1: Experience / quality select the film tier, switch it in place while a film plays, and are remembered.
// Verified on what is actually requested and drawn (manifest variant, canvas size, frame, pixels), not on the menu.
const { test, expect } = require("@playwright/test");

const waitForDirector = page => page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 15000 });
async function scrollToProgress(page, t) {
  await page.evaluate(progress => {
    const sections = Array.from(document.querySelectorAll("[data-cte-step]"));
    const tops = sections.map(s => window.scrollY + s.getBoundingClientRect().top);
    const i = Math.min(sections.length - 2, Math.floor(progress));
    window.scrollTo({ top: Math.round(tops[i] + (progress - i) * (tops[i + 1] - tops[i])), behavior: "instant" });
  }, t);
}
// The film's settled state: the frame it wants is on the canvas and the film is fully shown.
const filmState = (page, id = "cte-sequence") => page.evaluate(id => {
  const c = document.querySelector(`[data-testid=${id}]`);
  const settled = c.dataset.frame !== undefined && c.dataset.frame === c.dataset.wanted && Number(c.style.opacity) > 0.99;
  return settled ? { size: `${c.width}x${c.height}`, frame: Number(c.dataset.frame) } : null;
}, id);
async function settledFilm(page, id, size) {
  await expect.poll(async () => (await filmState(page, id))?.size ?? "", { timeout: 30000 }).toBe(size);
  return filmState(page, id);
}
// Mean brightness of a few canvas samples: a blank or black canvas reads ~0.
const brightness = (page, id = "cte-sequence") => page.evaluate(id => {
  const c = document.querySelector(`[data-testid=${id}]`), ctx = c.getContext("2d");
  let sum = 0, n = 0;
  for (const fx of [0.3, 0.5, 0.7]) for (const fy of [0.3, 0.5, 0.7]) { const d = ctx.getImageData(Math.floor(c.width * fx), Math.floor(c.height * fy), 1, 1).data; sum += d[0] + d[1] + d[2]; n++; }
  return sum / n / 3;
}, id);
// The settings live in the header's Experience panel (a closed <details> until opened).
async function openControls(page) {
  const details = page.locator(".cte-experience-controls");
  if (!(await details.evaluate(d => d.open))) await details.locator("summary").click();
}
async function choose(page, name, value) {
  await openControls(page);
  await page.getByRole("combobox", { name }).selectOption(value);
}
async function expectChoices(page, experience, quality) {
  await openControls(page);
  await expect(page.getByRole("combobox", { name: "Experience mode" })).toHaveValue(experience);
  await expect(page.getByRole("combobox", { name: "3D rendering quality" })).toHaveValue(quality);
}
function watch(page) {
  const seen = { requests: [], failures: [], errors: [] };
  page.on("request", r => { if (r.url().includes("/cinematic/")) seen.requests.push(new URL(r.url()).pathname); });
  page.on("response", r => { if (r.status() >= 400) seen.failures.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  page.on("pageerror", e => seen.errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") seen.errors.push(m.text()); });
  return seen;
}
const manifests = seen => seen.requests.filter(u => u.endsWith("/manifest.json"));
const clean = seen => { expect(seen.failures).toEqual([]); expect(seen.errors).toEqual([]); };
const desktopOnly = page => test.skip(page.viewportSize().width <= 800, "landscape tiers");

test("first visit: Balanced and Automatic, standard frames only", async ({ page }) => {
  desktopOnly(page);
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  await expectChoices(page, "balanced", "auto");
  await scrollToProgress(page, 2.6);
  await settledFilm(page, "cte-sequence", "1280x720");
  expect(manifests(seen)).toEqual(["/cinematic/pipeline/desktop/manifest.json"]);
  expect(seen.requests.filter(u => u.includes("-hd/"))).toEqual([]);
  clean(seen);
});

test("Cinematic chosen before a film loads asks for the HD master directly", async ({ page }) => {
  desktopOnly(page);
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  await choose(page, "Experience mode", "cinematic");
  await scrollToProgress(page, 2.6);
  await settledFilm(page, "cte-sequence", "1920x1080");
  expect(manifests(seen)).toEqual(["/cinematic/pipeline/desktop-hd/manifest.json"]);
  clean(seen);
});

test("a playing film switches tier in place: same frame and scroll, no resize, never blank, and back again", async ({ page }) => {
  desktopOnly(page);
  test.setTimeout(120000);
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  await page.evaluate(() => { window.__resizes = 0; addEventListener("resize", () => window.__resizes++); });
  await scrollToProgress(page, 2.6);
  const before = await settledFilm(page, "cte-sequence", "1280x720");
  const scrollY = await page.evaluate(() => scrollY);
  const progress = await page.locator("[data-testid=code-to-experience]").getAttribute("data-progress");
  for (const [name, value, size] of [["Experience mode", "cinematic", "1920x1080"], ["3D rendering quality", "low", "1280x720"], ["3D rendering quality", "high", "1920x1080"], ["Experience mode", "balanced", "1920x1080"], ["3D rendering quality", "auto", "1280x720"]]) {
    // Sample every display frame while the switch happens: the film must stay fully shown with a real picture.
    await page.evaluate(() => {
      window.__samples = [];
      const c = document.querySelector("[data-testid=cte-sequence]");
      const tick = () => { window.__samples.push([Number(c.style.opacity), c.width, c.dataset.frame ?? null]); window.__sampler = requestAnimationFrame(tick); };
      window.__sampler = requestAnimationFrame(tick);
    });
    await choose(page, name, value);
    const after = await settledFilm(page, "cte-sequence", size);
    const samples = await page.evaluate(() => { cancelAnimationFrame(window.__sampler); return window.__samples; });
    expect(samples.length, `${name} → ${value}`).toBeGreaterThan(0);
    expect(Math.min(...samples.map(s => s[0])), `${name} → ${value}: the film never fades`).toBeGreaterThan(0.99);
    expect(samples.filter(s => s[1] <= 1 || s[2] === null), `${name} → ${value}: never an empty canvas`).toEqual([]);
    expect(after.frame).toBe(before.frame);
    expect(await brightness(page)).toBeGreaterThan(8);
  }
  expect(await page.evaluate(() => scrollY)).toBe(scrollY);
  await expect(page.locator("[data-testid=code-to-experience]")).toHaveAttribute("data-progress", progress);
  expect(await page.evaluate(() => window.__resizes)).toBe(0);
  expect(manifests(seen)).toEqual(["/cinematic/pipeline/desktop/manifest.json", "/cinematic/pipeline/desktop-hd/manifest.json", "/cinematic/pipeline/desktop/manifest.json", "/cinematic/pipeline/desktop-hd/manifest.json", "/cinematic/pipeline/desktop/manifest.json"]);
  clean(seen);
});

test("rapid consecutive changes settle on the last choice", async ({ page }) => {
  desktopOnly(page);
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  await scrollToProgress(page, 5.5);
  const before = await settledFilm(page, "cte-sequence-runtime", "1280x720");
  for (const value of ["high", "low", "high", "auto", "high"]) await choose(page, "3D rendering quality", value);
  const after = await settledFilm(page, "cte-sequence-runtime", "1920x1080");
  expect(after.frame).toBe(before.frame);
  clean(seen);
});

test("choices survive a reload and load the chosen tier directly", async ({ page }) => {
  desktopOnly(page);
  await page.goto("/"); await waitForDirector(page);
  await choose(page, "Experience mode", "cinematic");
  await choose(page, "3D rendering quality", "high");
  const seen = watch(page);
  await page.reload(); await waitForDirector(page);
  await expectChoices(page, "cinematic", "high");
  await scrollToProgress(page, 2.6);
  await settledFilm(page, "cte-sequence", "1920x1080");
  expect(manifests(seen)).toEqual(["/cinematic/pipeline/desktop-hd/manifest.json"]);
  clean(seen);
});

test("invalid or unavailable storage falls back to the defaults without errors", async ({ browser, baseURL }) => {
  for (const init of [
    () => localStorage.setItem("eo-preferences", '{"v":1,"experience":"rocket","quality":7}'),
    () => Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("denied", "SecurityError"); } }),
  ]) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.addInitScript(init);
    const seen = watch(page);
    await page.goto("/"); await waitForDirector(page);
    await expectChoices(page, "balanced", "auto");
    await choose(page, "Experience mode", "cinematic");
    await scrollToProgress(page, 2.6);
    await settledFilm(page, "cte-sequence", "1920x1080");
    clean(seen);
    await context.close();
  }
});

test("reduced motion never loads a film, whatever quality is stored", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("eo-preferences", '{"v":1,"experience":"cinematic","quality":"high"}'));
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  for (const t of [2.6, 5.5, 8.3]) { await scrollToProgress(page, t); await page.waitForTimeout(1200); }
  expect(seen.requests).toEqual([]);
  clean(seen);
  await context.close();
});

test("portrait: High uses the portrait HD masters, and the Library film keeps its standard frames without a missing request", async ({ page }) => {
  test.skip(page.viewportSize().width > 800, "portrait tiers");
  test.setTimeout(90000);
  const seen = watch(page);
  await page.goto("/"); await waitForDirector(page);
  await choose(page, "3D rendering quality", "high");
  await scrollToProgress(page, 2.6);
  await settledFilm(page, "cte-sequence", "720x1280");
  await scrollToProgress(page, 8.3);
  await settledFilm(page, "cte-sequence-library", "540x960");
  expect(seen.requests.filter(u => u.includes("/library/mobile-hd/"))).toEqual([]);
  clean(seen);
});
