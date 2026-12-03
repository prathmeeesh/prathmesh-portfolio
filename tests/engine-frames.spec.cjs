// Diagnostic: how many animation frames each engine produces here, on a static page and on the living homepage, and
// what the homepage's own layers cost. Separates engine/test-machine limits from regressions in the page.
const { test, expect } = require("@playwright/test");

const frames = page => page.evaluate(() => new Promise(resolve => {
  let n = 0, worst = 0, last = performance.now();
  const start = last;
  const tick = now => { n++; worst = Math.max(worst, now - last); last = now; if (now - start < 2000) requestAnimationFrame(tick); else resolve({ fps: Math.round(n / ((now - start) / 1000)), worstMs: Math.round(worst) }); };
  requestAnimationFrame(tick);
}));

test("animation frame rate: static page vs living homepage (diagnostic)", async ({ page }, info) => {
  test.setTimeout(90000);
  const out = {};
  await page.goto("/quick");
  await page.waitForTimeout(800);
  out.quick = await frames(page);
  await page.goto("/#build");
  await page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 20000 });
  await expect(page.getByTestId("cte-sequence")).toHaveAttribute("data-frame", /\d+/, { timeout: 25000 });
  await page.waitForTimeout(1500);
  out.living = { ...(await frames(page)), tier: await page.getByTestId("code-to-experience").getAttribute("data-ambient-tier") };
  await page.getByRole("button", { name: "Pause Motion" }).click();
  await page.waitForTimeout(800);
  out.paused = await frames(page);
  console.log(`ENGINE ${info.project.name} ${JSON.stringify(out)}`);
  expect(out.quick.fps).toBeGreaterThan(0);
});
