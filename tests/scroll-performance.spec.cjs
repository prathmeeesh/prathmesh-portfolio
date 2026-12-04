// Scroll smoothness measurement for the cinematic journey (same path, viewport and browser for every build).
// Records rAF frame times, long tasks and how the visible film frame follows the scroll: large per-frame jumps
// read as stutter even when frame times are fine. Results are written to test-results/scroll-performance-*.json.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const GPU = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"];
test.describe.configure({ mode: "serial" });

// Film tiers on disk: the HD masters are measured separately from the base frames (pinned with __cteFilmTier).
const HD = fs.existsSync(path.join(__dirname, "..", "public", "cinematic", "pipeline", "desktop-hd", "manifest.json"));
const TIERS = HD ? ["base", "hd"] : ["base"];

async function measure(page, label, css = "", only = null, { notch = 100, every = 60, init = null, tier = "base" } = {}) {
  await page.addInitScript(t => { window.__cteFilmTier = t; }, tier);
  if (init) await page.addInitScript(init);
  await page.goto("/");
  if (css) await page.addStyleTag({ content: css });
  await page.locator("[data-testid=code-to-experience][data-director]").waitFor({ state: "attached", timeout: 15000 });
  await page.waitForTimeout(1500);
  const end = await page.evaluate(() => {
    const tops = Array.from(document.querySelectorAll("[data-cte-step]")).map(s => s.getBoundingClientRect().top + scrollY);
    return Math.round(tops[8] + 0.8 * (tops[9] - tops[8]));   // t = 8.8: through all three films
  });
  await page.evaluate(() => {
    window.__rows = []; window.__long = [];
    new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push([e.duration, Number(document.querySelector("[data-testid=code-to-experience]").dataset.progress || 0)]))).observe({ type: "longtask" });
    const films = ["cte-sequence", "cte-sequence-runtime", "cte-sequence-library"].map(id => document.querySelector(`[data-testid=${id}]`));
    const site = document.querySelector("[data-testid=code-to-experience]");
    let last = performance.now();
    const loop = now => {
      const visible = films.map(c => [Number(c.style.opacity || 0), Number(c.dataset.frame ?? -1), Number(c.dataset.wanted ?? -1)]);
      window.__rows.push([now - last, scrollY, Number(site.dataset.progress || 0), visible, Number(site.dataset.filmStride || 1)]);
      last = now; window.__raf = requestAnimationFrame(loop);
    };
    window.__raf = requestAnimationFrame(loop);
  });
  // Default: a typical mouse-wheel spin, 100 px notches about 16 times a second.
  const passes = {};
  for (const [name, dir] of [["forward-cold", 1], ["reverse", -1], ["forward-warm", 1]].filter(([n]) => !only || only.includes(n))) {
    const start = await page.evaluate(() => window.__rows.length);
    const target = dir > 0 ? end : 0;
    for (let guard = 0; guard < 600; guard++) {
      const y = await page.evaluate(() => scrollY);
      if ((dir > 0 && y >= target - 2) || (dir < 0 && y <= 2)) break;
      await page.mouse.wheel(0, dir * notch);
      await page.waitForTimeout(every);
    }
    await page.waitForTimeout(900);
    passes[name] = [start, await page.evaluate(() => window.__rows.length)];
    if (name === "reverse") await page.waitForTimeout(500);
  }
  const { rows, long } = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return { rows: window.__rows, long: window.__long }; });
  const q = (list, p) => { const s = [...list].sort((a, b) => a - b); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : 0; };
  const summary = {};
  for (const [name, [a, b]] of Object.entries(passes)) {
    const part = rows.slice(a + 1, b);
    const dts = part.map(r => r[0]);
    // Visible film motion per rendered frame: the frame index of the dominant (most opaque) film.
    const jumps = [], lags = [];
    for (let i = 1; i < part.length; i++) {
      const pick = r => { let k = -1; r[3].forEach((f, j) => { if (f[0] > 0 && (k < 0 || f[0] > r[3][k][0])) k = j; }); return k; };
      const k0 = pick(part[i - 1]), k1 = pick(part[i]);
      if (k0 < 0 || k0 !== k1) continue;
      const f0 = part[i - 1][3][k0], f1 = part[i][3][k1];
      if (f1[0] < 0.5) continue;
      jumps.push(Math.abs(f1[1] - f0[1]));
      if (f1[2] >= 0) lags.push(Math.abs(f1[2] - f1[1]));
    }
    const moving = jumps.filter(j => j > 0);
    summary[name] = {
      rafFrames: dts.length, frameMs: { median: q(dts, 0.5), p95: q(dts, 0.95), max: q(dts, 1) }, over33ms: dts.filter(d => d > 33.4).length,
      filmSteps: moving.length, filmJump: { median: q(moving, 0.5), p95: q(moving, 0.95), max: q(moving, 1) },
      bigJumps: moving.filter(j => j >= 4).length, filmLagP95: q(lags, 0.95),
      halfRateFrames: part.filter(r => r[4] > 1).length,
    };
  }
  const resources = await page.evaluate(() => {
    const films = performance.getEntriesByType("resource").filter(e => e.name.includes("/cinematic/"));
    return { filmRequests: films.length, filmKB: Math.round(films.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  });
  const result = { label, viewport: page.viewportSize(), browser: "chromium", input: { notch, every }, tier, ...resources,
    longTasks: { count: long.length, totalMs: Math.round(long.reduce((s, d) => s + d[0], 0)), top: long.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([d, t]) => `${Math.round(d)}ms@t${t.toFixed(2)}`) }, passes: summary };
  fs.mkdirSync(path.join(__dirname, "..", "test-results"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "..", "test-results", `scroll-performance-${label}.json`), JSON.stringify(result, null, 1));
  console.log(JSON.stringify(result));
  return result;
}

// Two input models on the same path: instant wheel steps (headless default) and Chromium's animated smooth wheel
// scrolling, which is what desktop Chrome on Windows does by default.
for (const [mode, args] of [["instant-wheel", GPU], ["smooth-wheel", [...GPU, "--enable-smooth-scrolling"]]]) {
  test(`scroll smoothness through all three films, ${mode} (measurement)`, async ({ playwright, viewport, baseURL }, info) => {
    test.setTimeout(360000 * TIERS.length);
    const browser = await playwright.chromium.launch({ args });
    try {
      for (const tier of TIERS) {
        const context = await browser.newContext({ viewport, baseURL });
        const page = await context.newPage();
        const result = await measure(page, `${info.project.name}-${mode}-${tier}-${process.env.EO_PERF_LABEL || "run"}`, "", null, { tier });
        // Behavioural floor only; the numbers themselves are the comparison record.
        expect(result.passes["forward-warm"].rafFrames).toBeGreaterThan(100);
        await context.close();
      }
    } finally { await browser.close(); }
  });
}

// Adaptive film scheduling at three scroll speeds (slow, typical, fast; each forward, reverse and forward again),
// against the same build with the film presented on every display frame. Pacing and film jumps are the record.
test("film scheduling at slow, typical and fast scroll speeds, adaptive and fixed (measurement)", async ({ playwright, viewport, baseURL }, info) => {
  test.setTimeout(1500000);
  const browser = await playwright.chromium.launch({ args: GPU });
  try {
    for (const [speed, input] of [["slow", { notch: 40, every: 100 }], ["typical", { notch: 100, every: 60 }], ["fast", { notch: 240, every: 40 }]]) {
      for (const mode of ["adaptive", "fixed"]) {
        const context = await browser.newContext({ viewport, baseURL });
        const page = await context.newPage();
        const init = mode === "fixed" ? () => { window.__cteFixedFilmStride = true; } : null;
        const result = await measure(page, `${info.project.name}-sched-${speed}-${mode}-${process.env.EO_PERF_LABEL || "run"}`, "", null, { ...input, init });
        if (mode === "fixed") for (const pass of Object.values(result.passes)) expect(pass.halfRateFrames).toBe(0);
        await context.close();
      }
    }
  } finally { await browser.close(); }
});

// Diagnostic: the same instant-wheel path with the film-surface layer switched off, to isolate its cost.
test("scroll smoothness, surfaces-off (diagnostic)", async ({ playwright, viewport, baseURL }, info) => {
  test.setTimeout(360000);
  const browser = await playwright.chromium.launch({ args: GPU });
  try {
    const page = await (await browser.newContext({ viewport, baseURL })).newPage();
    await measure(page, `${info.project.name}-surfaces-off`, ".cte-anchors{display:none!important}");
  } finally { await browser.close(); }
});

// Diagnostic: a Chromium timeline trace of the same path, summarised to the long tasks and what ran inside them.
test("scroll trace of long tasks (diagnostic)", async ({ playwright, viewport, baseURL }, info) => {
  test.setTimeout(360000);
  const browser = await playwright.chromium.launch({ args: GPU });
  const file = path.join(__dirname, "..", "test-results", `scroll-trace-${info.project.name}.json`);
  try {
    const page = await (await browser.newContext({ viewport, baseURL })).newPage();
    await browser.startTracing(page, { path: file, categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.invalidationTracking", "v8", "v8.execute", "blink.user_timing", "gpu"] });
    await measure(page, `${info.project.name}-trace`, "", ["forward-cold"]);
    await browser.stopTracing();
  } finally { await browser.close(); }
  const events = JSON.parse(fs.readFileSync(file, "utf8")).traceEvents;
  const main = new Set(events.filter(e => e.name === "thread_name" && e.args?.name === "CrRendererMain").map(e => `${e.pid}:${e.tid}`));
  const onMain = events.filter(e => main.has(`${e.pid}:${e.tid}`) && e.ph === "X" && e.dur);
  const tasks = onMain.filter(e => e.name === "RunTask" && e.dur > 100000).sort((a, b) => b.dur - a.dur).slice(0, 8);
  const report = tasks.map(task => {
    const inside = onMain.filter(e => e !== task && e.ts >= task.ts && e.ts + e.dur <= task.ts + task.dur && e.name !== "RunTask");
    const byName = {};
    for (const e of inside) byName[e.name] = (byName[e.name] || 0) + e.dur;
    const urls = [...new Set(inside.filter(e => e.args?.data?.url || e.args?.data?.functionName).map(e => `${e.args.data.functionName || ""}@${(e.args.data.url || "").split("/").pop()}:${e.args.data.lineNumber ?? ""}`))].slice(0, 6);
    return { ms: Math.round(task.dur / 1000), top: Object.entries(byName).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, d]) => `${n}:${Math.round(d / 1000)}`), urls };
  });
  // Where main-thread time goes over the whole path (self time is approximated by top-level task children).
  const totals = {};
  for (const e of onMain) if (e.name !== "RunTask" && e.name !== "ThreadControllerImpl::RunTask") totals[e.name] = (totals[e.name] || 0) + e.dur;
  const busy = onMain.filter(e => e.name === "RunTask").reduce((sum, e) => sum + e.dur, 0);
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([n, d]) => `${n}:${Math.round(d / 1000)}`);
  const functions = {};
  for (const e of onMain) if (e.name === "FunctionCall" && e.args?.data) { const k = `${e.args.data.functionName || "?"}@${(e.args.data.url || "").split("/").pop()}:${e.args.data.lineNumber ?? ""}`; functions[k] = (functions[k] || 0) + e.dur; }
  const fnTop = Object.entries(functions).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, d]) => `${n}=${Math.round(d / 1000)}`);
  // Style recalculation: how many elements each recalc touched, and what invalidated them.
  const recalcs = onMain.filter(e => e.name === "UpdateLayoutTree");
  const elements = recalcs.map(e => e.args?.elementCount ?? e.args?.data?.elementCount ?? 0);
  const reasons = {};
  for (const e of events) {
    if (!/InvalidationTracking/.test(e.name)) continue;
    const d = e.args?.data ?? {};
    const k = `${e.name.replace("InvalidationTracking", "")}|${d.reason || d.changedAttribute || d.changedPseudo || d.changedClass || d.changedId || ""}|${d.nodeName || ""}|${d.attribute || d.changedAttribute || ""}`;
    reasons[k] = (reasons[k] || 0) + 1;
  }
  const style = { recalcs: recalcs.length, elementsTotal: elements.reduce((a, b) => a + b, 0), elementsMax: Math.max(0, ...elements),
    topReasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => `${n} ${k}`) };
  fs.writeFileSync(file.replace(".json", "-summary.json"), JSON.stringify({ report, busyMs: Math.round(busy / 1000), top, fnTop, style }, null, 1));
  console.log("STYLE " + JSON.stringify(style));
  fs.unlinkSync(file);
  console.log("TRACE " + JSON.stringify(report));
  console.log("TOTALS " + JSON.stringify({ busyMs: Math.round(busy / 1000), top, fnTop }));
});
