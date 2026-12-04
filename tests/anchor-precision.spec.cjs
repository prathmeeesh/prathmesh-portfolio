// Diagnostic: how precisely each engine places the film surfaces. For every visible surface it reports the corner
// error from the computed transform (as the engine serialises it), from the transform the code wrote, and the error
// of the element's on-screen bounding box against the exported quad's bounding box (geometry as actually laid out).
const { test } = require("@playwright/test");

test("surface placement precision per engine (diagnostic)", async ({ page }, info) => {
  test.setTimeout(240000);
  await page.goto("/");
  await page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 20000 });
  const variant = page.viewportSize().width <= 800 ? "mobile" : "desktop";
  for (const [scene, t] of [["pipeline", 1.85], ["pipeline", 2.49], ["pipeline", 3.04], ["runtime", 5.85]]) {
    await page.evaluate(p => {
      const s = Array.from(document.querySelectorAll("[data-cte-step]"));
      const tops = s.map(x => scrollY + x.getBoundingClientRect().top);
      const i = Math.min(s.length - 2, Math.floor(p));
      scrollTo({ top: Math.round(tops[i] + (p - i) * (tops[i + 1] - tops[i])), behavior: "instant" });
    }, t);
    const canvasId = scene === "pipeline" ? "cte-sequence" : `cte-sequence-${scene}`;
    await page.waitForFunction(({ scene, canvasId }) => {
      const c = document.querySelector(`[data-testid=${canvasId}]`), l = document.querySelector(`.cte-anchor-film[data-scene=${scene}]`);
      return c && l && c.dataset.frame === c.dataset.wanted && l.dataset.frame === c.dataset.frame;
    }, { scene, canvasId }, { timeout: 30000 });
    await page.waitForTimeout(400);
    const data = await (await page.request.get(`/cinematic/${scene}/${variant}/anchors.json`)).json();
    const out = await page.evaluate(({ data, scene }) => {
      const layer = document.querySelector(`.cte-anchor-film[data-scene=${scene}]`);
      const frame = Number(layer.dataset.frame);
      const vw = innerWidth, vh = innerHeight;
      const scale = Math.max(vw / data.width, vh / data.height), ox = (vw - data.width * scale) / 2, oy = (vh - data.height * scale) / 2;
      const items = [...layer.children];
      const rows = [];
      data.anchors.forEach((a, i) => {
        const item = items[i], row = a.rows[frame];
        if (!row || getComputedStyle(item).display === "none") return;
        const w = item.offsetWidth, h = item.offsetHeight;
        const quad = [0, 1, 2, 3].map(k => [ox + row[2 * k] * data.width * scale, oy + row[2 * k + 1] * data.height * scale]);
        const err = m => Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y], k) => { const p = m.transformPoint(new DOMPoint(x, y, 0, 1)); return Math.hypot(p.x / p.w - quad[k][0], p.y / p.w - quad[k][1]); }));
        const r = item.getBoundingClientRect();
        const xs = quad.map(q => q[0]), ys = quad.map(q => q[1]);
        const bbox = Math.max(Math.abs(r.left - Math.min(...xs)), Math.abs(r.right - Math.max(...xs)), Math.abs(r.top - Math.min(...ys)), Math.abs(r.bottom - Math.max(...ys)));
        rows.push({ id: a.id, w, h, computed: +err(new DOMMatrix(getComputedStyle(item).transform)).toFixed(3), written: +err(new DOMMatrix(item.style.transform)).toFixed(3), bbox: +bbox.toFixed(3), quadSpan: +Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)).toFixed(0), sample: getComputedStyle(item).transform.slice(0, 90) });
      });
      return { frame, rows: rows.sort((a, b) => b.computed - a.computed).slice(0, 6) };
    }, { data, scene });
    console.log(`PRECISION ${info.project.name} ${scene} t=${t} frame=${out.frame} ${JSON.stringify(out.rows)}`);
  }
});
