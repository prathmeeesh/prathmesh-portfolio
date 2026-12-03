// V4: continuous scene motion at arbitrary scroll positions, typography reveals and hero composition.
const { test, expect } = require("@playwright/test");

const site = page => page.getByTestId("code-to-experience");
const waitForDirector = page => page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 15000 });
async function scrollToProgress(page, t) {
  await page.evaluate(progress => {
    const sections = Array.from(document.querySelectorAll("[data-cte-step]"));
    const tops = sections.map(s => window.scrollY + s.getBoundingClientRect().top);
    const i = Math.min(sections.length - 2, Math.floor(progress));
    window.scrollTo({ top: Math.round(tops[i] + (progress - i) * (tops[i + 1] - tops[i])), behavior: "instant" });
  }, t);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
// A cheap fingerprint of the ambient layer's pixels.
const lightPrint = page => page.getByTestId("ambient-light").evaluate(c => {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let a = 0, b = 0;
  for (let i = 3; i < d.length; i += 4) { a += d[i]; b += d[i] * (i % 997); }
  return `${c.width}x${c.height}:${a}:${b}`;
});

test("chapters 01–09 keep living after scrolling stops, at arbitrary positions, and Pause Motion stops every layer", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto("/");
  await waitForDirector(page);
  // 01 — the studio camera breathes (photograph, loop and editor together).
  const camera = () => page.locator(".cte-camera").evaluate(el => el.style.transform);
  await expect.poll(camera, { timeout: 5000 }).not.toBe("");
  const c0 = await camera();
  await page.waitForTimeout(700);
  expect(await camera()).not.toBe(c0);
  // 02 — the live editor keeps working mid-zoom (perspective comes from the screen's own homography).
  await scrollToProgress(page, 0.83);
  await expect(site(page)).toHaveAttribute("data-ambient-running", "true");
  const editorAnimations = await page.locator(".cte-screen .cte-current-line").evaluate(el => el.getAnimations().filter(a => a.playState === "running").length);
  expect(editorAnimations).toBeGreaterThan(0);
  // 02–09 — the rendered films: light sources keep moving at off-centre positions in every film chapter.
  for (const t of [1.83, 2.37, 3.62, 4.18, 5.71, 6.44, 7.18, 8.31]) {
    await scrollToProgress(page, t);
    await expect.poll(() => page.getByTestId("ambient-light").evaluate(c => Number(c.style.opacity)), { timeout: 25000, message: `ambient at t=${t}` }).toBeGreaterThan(0.3);
    const a = await lightPrint(page);
    await page.waitForTimeout(600);
    expect(await lightPrint(page), `moving at t=${t}`).not.toBe(a);
  }
  // The base film itself stays still while the light moves (no film seeking from time).
  const frame = await page.getByTestId("cte-sequence-library").getAttribute("data-frame");
  await page.waitForTimeout(500);
  await expect(page.getByTestId("cte-sequence-library")).toHaveAttribute("data-frame", frame);
  // Pause Motion: the light fades out and stays still; CSS motion stops too.
  await page.getByRole("button", { name: "Pause Motion" }).click();
  await expect.poll(() => page.getByTestId("ambient-light").evaluate(c => Number(c.style.opacity))).toBe(0);
  const paused = await lightPrint(page);
  await page.waitForTimeout(600);
  expect(await lightPrint(page)).toBe(paused);
  expect(await page.locator(".cte-grain").evaluate(el => el.getAnimations().length)).toBe(0);
  // The adaptive tier is reported (it may legitimately step down on a loaded test machine).
  expect(await site(page).getAttribute("data-ambient-tier")).toMatch(/^[0-2]$/);
});

test("the followed artifact carries an annotation of its current stage, attached to its exported position", async ({ page }) => {
  await page.goto("/");
  await waitForDirector(page);
  const variant = page.viewportSize().width <= 800 ? "mobile" : "desktop";
  test.skip(page.viewportSize().width <= 520, "the annotation is omitted on phones");
  const manifest = await (await page.request.get(`/cinematic/runtime/${variant}/manifest.json`)).json();
  await scrollToProgress(page, 5.3);
  await expect(page.getByTestId("cte-sequence-runtime")).toHaveAttribute("data-frame", /\d+/, { timeout: 25000 });
  await expect.poll(() => page.locator(".cte-callout").evaluate(el => Number(getComputedStyle(el).opacity)), { timeout: 10000 }).toBeGreaterThan(0.9);
  const t = Number(await site(page).getAttribute("data-progress"));
  const f = Math.round(Math.min(1, Math.max(0, (t - manifest.tStart) / (manifest.tEnd - manifest.tStart))) * (manifest.frames - 1));
  const beat = Object.entries(manifest.beats).find(([, [a, b]]) => f >= a && f <= b)[0];
  const labels = { edge: "HTTP GET", middleware: "Middleware", routing: "Routing", controller: "Controller", efcore: "EF Core", database: "SQL Server", response: "JSON" };
  await expect(page.locator(".cte-callout-text")).toContainText(labels[beat]);
  const vp = page.viewportSize();
  const scale = Math.max(vp.width / manifest.width, vp.height / manifest.height);
  const row = manifest.packet[f];
  const expected = { x: (vp.width - manifest.width * scale) / 2 + row[0] * manifest.width * scale, y: (vp.height - manifest.height * scale) / 2 + row[1] * manifest.height * scale };
  const actual = await page.locator(".cte-callout").evaluate(el => { const m = new DOMMatrix(getComputedStyle(el).transform); return { x: m.m41, y: m.m42 }; });
  expect(Math.hypot(actual.x - expected.x, actual.y - expected.y)).toBeLessThan(2);
});

test("headlines reveal once per chapter entry, never replay on small scroll movements, and are plain text without motion", async ({ page }) => {
  await page.goto("/");
  await waitForDirector(page);
  const word = id => page.locator(`#${id} .cte-word > span`).first();
  const lifted = id => word(id).evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  await expect(page.locator("#studio")).toHaveAttribute("data-revealed", "true");
  await expect(page.locator("#build")).toHaveAttribute("data-revealed", "false");
  test.skip(page.viewportSize().width <= 800, "the chapter rail is a desktop control; phones use the menu");
  await page.locator(".cte-rail a[href='#build']").click();
  await expect(page.locator("#build")).toHaveAttribute("data-revealed", "true");
  await expect.poll(() => lifted("build"), { timeout: 4000 }).toBeCloseTo(0, 0);
  // A small movement back and forth keeps it revealed (no replay).
  await page.mouse.wheel(0, -120); await page.waitForTimeout(250); await page.mouse.wheel(0, 120); await page.waitForTimeout(250);
  await expect(page.locator("#build")).toHaveAttribute("data-revealed", "true");
  expect(await lifted("build")).toBeCloseTo(0, 0);
  await expect(page.locator("#build h2")).toHaveText(/Testing\s+Before Release/);
});

test("reduced motion and no JavaScript both show every headline immediately", async ({ browser, baseURL }) => {
  for (const options of [{ reducedMotion: "reduce" }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext({ baseURL, ...options });
    const page = await context.newPage();
    await page.goto("/#deploy");
    if (options.javaScriptEnabled !== false) await waitForDirector(page);
    // Without JavaScript the opening line still rises once on load (CSS only), then rests as plain text.
    else await page.waitForTimeout(2500);   // page functions cannot poll with scripting disabled
    for (const id of ["studio", "deploy", "work"]) {
      const m = await page.locator(`#${id} .cte-word > span`).last().evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
      expect(Math.abs(m), `${id} ${JSON.stringify(options)}`).toBeLessThan(0.5);
      expect(await page.locator(`#${id} .cte-description`).evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);
    }
    await context.close();
  }
});

test("hero actions stay clear of the fixed bottom bar on common laptop and phone screens", async ({ browser, baseURL }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1536, height: 864 }, { width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ baseURL, viewport, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForLoadState("load");
    const geometry = await page.evaluate(() => {
      const cta = document.querySelector(".cte-section-studio .cte-primary").getBoundingClientRect();
      const bar = document.querySelector(".cte-bottom").getBoundingClientRect();
      const h1 = document.querySelector(".cte-section-studio h1").getBoundingClientRect();
      return { ctaBottom: cta.bottom, barTop: bar.top, h1Height: h1.height, fontSize: parseFloat(getComputedStyle(document.querySelector(".cte-section-studio h1")).fontSize) };
    });
    if (viewport.width > 800) {
      expect(geometry.ctaBottom, JSON.stringify({ viewport, geometry })).toBeLessThan(geometry.barTop - 16);
      expect(geometry.fontSize).toBeGreaterThanOrEqual(46);
    }
    await context.close();
  }
});

test("live surfaces sit on the films' own geometry at any frame and keep working in time", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto("/");
  await waitForDirector(page);
  const variant = page.viewportSize().width <= 800 ? "mobile" : "desktop";
  let checked = 0;
  // Includes the three former coverage gaps: the approach to the CI hall (2.49), the entry into the data hall (3.04)
  // and the database query → records transition (the descent into the shaft at 5.85, the index at 5.97).
  for (const [scene, t] of [["pipeline", 1.85], ["pipeline", 2.49], ["pipeline", 2.93], ["pipeline", 3.04], ["pipeline", 3.58], ["runtime", 4.45], ["runtime", 5.85], ["runtime", 5.97], ["runtime", 6.47], ["runtime", 7.12], ["library", 8.26]]) {
    await scrollToProgress(page, t);
    const layer = page.locator(`.cte-anchor-film[data-scene=${scene}]`);
    await expect(layer).toHaveAttribute("data-anchors", /^[1-9]\d*$/, { timeout: 25000 });
    // The surfaces follow the frame actually on screen (not the one being decoded); wait until the film has settled
    // on the frame it wants, then compare within one evaluation.
    const canvasId = scene === "pipeline" ? "cte-sequence" : `cte-sequence-${scene}`;
    const settled = () => page.evaluate(({ scene, canvasId }) => {
      const c = document.querySelector(`[data-testid=${canvasId}]`), l = document.querySelector(`.cte-anchor-film[data-scene=${scene}]`);
      return c.dataset.frame === c.dataset.wanted && l.dataset.frame === c.dataset.frame ? Number(c.dataset.frame) : -1;
    }, { scene, canvasId });
    await expect.poll(settled, { timeout: 20000 }).toBeGreaterThanOrEqual(0);
    await page.waitForTimeout(300);
    const frame = await settled();
    expect(frame).toBeGreaterThanOrEqual(0);
    const data = await (await page.request.get(`/cinematic/${scene}/${variant}/anchors.json`)).json();
    const expected = data.anchors.filter(a => a.rows[frame]);
    expect(expected.length, `${scene} at t=${t} has live surfaces`).toBeGreaterThan(0);
    // Perspective-correct: each visible element's projected corners equal the exported corners of that frame.
    const errors = await layer.evaluate((el, { data, frame }) => {
      const vw = innerWidth, vh = innerHeight;
      const scale = Math.max(vw / data.width, vh / data.height), ox = (vw - data.width * scale) / 2, oy = (vh - data.height * scale) / 2;
      const items = [...el.children];
      return data.anchors.map((a, i) => {
        const row = a.rows[frame];
        const item = items[i];
        // Hidden: off screen, behind the camera, occluded, or beyond the per-frame budget of live surfaces.
        if (getComputedStyle(item).display === "none") return 0;
        if (!row) return 999;                                   // shown without a surface to sit on
        const m = new DOMMatrix(getComputedStyle(item).transform);
        const w = item.offsetWidth, h = item.offsetHeight;
        return Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y], k) => {
          const p = m.transformPoint(new DOMPoint(x, y, 0, 1));
          return Math.hypot(p.x / p.w - (ox + row[2 * k] * data.width * scale), p.y / p.w - (oy + row[2 * k + 1] * data.height * scale));
        }));
      });
    }, { data, frame });
    expect(Math.max(...errors), `${scene} corner error (px)`).toBeLessThan(1.5);
    expect(await layer.evaluate(el => [...el.children].filter(c => getComputedStyle(c).display !== "none").length)).toBeGreaterThan(0);
    // And they are alive: their content animates in time.
    const running = await layer.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === "running").length);
    expect(running).toBeGreaterThan(0);
    checked++;
  }
  expect(checked).toBe(11);
  await page.getByRole("button", { name: "Pause Motion" }).click();
  const runningPaused = await page.locator(".cte-anchors").evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === "running").length);
  expect(runningPaused).toBe(0);
});

test("chapter copy over the films dissolves before it can pass under the header (desktop title cards)", async ({ page }) => {
  test.skip(page.viewportSize().width <= 800, "portrait keeps its own pinned reading band");
  test.setTimeout(120000);
  await page.goto("/");
  await waitForDirector(page);
  const header = await page.locator(".cte-header").evaluate(el => el.getBoundingClientRect().bottom);
  let seen = 0;
  for (let t = 1.1; t <= 8.95; t += 0.15) {
    await scrollToProgress(page, t);
    await page.waitForTimeout(750);                               // longer than the 0.55 s dissolve
    const plates = await page.evaluate(() => Array.from(document.querySelectorAll("[data-cte-step]")).slice(1, 9).map(s => {
      const copy = s.querySelector(".cte-copy"), r = copy.getBoundingClientRect();
      return { id: s.id, top: r.top, bottom: r.bottom, opacity: Number(getComputedStyle(copy).opacity) };
    }));
    for (const p of plates) {
      if (p.bottom < 0 || p.top > page.viewportSize().height || p.opacity < 0.05) continue;
      seen++;
      expect(p.top, `${p.id} at t=${t.toFixed(2)} is clear of the header`).toBeGreaterThanOrEqual(header - 1);
    }
  }
  expect(seen).toBeGreaterThan(20);                               // plates were actually on screen and checked
});
