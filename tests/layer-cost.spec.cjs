// Diagnostic: frame rate of the living homepage with each decorative layer removed in turn, per engine.
const { test, expect } = require("@playwright/test");

const fps = page => page.evaluate(() => new Promise(resolve => {
  let n = 0; const start = performance.now();
  const tick = now => { n++; if (now - start < 1500) requestAnimationFrame(tick); else resolve(Math.round(n / ((now - start) / 1000))); };
  requestAnimationFrame(tick);
}));

const VARIANTS = {
  all: "/* every layer */",
  noGrain: ".cte-grain{display:none!important}",
  noLight: ".cte-ambient-light{display:none!important}",
  noAnchors: ".cte-anchors{display:none!important}",
  noActivity: ".cte-activity,.cte-pipeline-indicator{display:none!important}",
  noBlend: ".cte-grain,.cte-ambient-light,.cte-anchors{display:none!important}",
  noFilms: ".cte-sequence{display:none!important}",
  bare: ".cte-grain,.cte-ambient-light,.cte-anchors,.cte-sequence,.cte-activity,.cte-callout{display:none!important}",
  noCamera: ".cte-camera{display:none!important}",
  noClip: ".cte-copy{clip-path:none!important}",
  noChrome: ".cte-header,.cte-bottom,.cte-rail,.cte-progress{display:none!important}",
  noStage: ".cte-stage{display:none!important}",
  noMain: ".cte-main,.cte-footer{display:none!important}",
};

for (const at of ["build", "deploy"]) test(`layer cost at #${at} (diagnostic)`, async ({ page }, info) => {
  test.setTimeout(120000);
  await page.goto(`/#${at}`);
  await page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 20000 });
  await expect(page.getByTestId("cte-sequence")).toHaveAttribute("data-frame", /\d+/, { timeout: 25000 });
  await page.waitForTimeout(1500);
  const out = {};
  for (const [name, css] of Object.entries(VARIANTS)) {
    const handle = await page.addStyleTag({ content: css });
    await page.waitForTimeout(500);
    out[name] = await fps(page);
    await handle.evaluate(el => el.remove());
  }
  console.log(`LAYERS ${info.project.name} #${at} ${JSON.stringify(out)}`);
  expect(out.all).toBeGreaterThan(0);
});
