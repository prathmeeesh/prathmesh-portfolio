// Live content attached to the rendered films' own surfaces (perspective-correct, at any scroll position).
// Each film has an anchors.json exported from its Blender scene (EO-Creative/blender/scripts/scene_anchors.py): for
// every frame, the projected corners of surfaces such as server-rack fronts, CI status strips, the conveyor, the
// request track, status cards, the matching records, the JSON response card and the Folio monitor — or 0 where the
// surface is off screen, behind the camera, facing away or hidden behind scene geometry.
// The director positions these elements from the frame actually on screen (scroll); CSS animates their content in
// time (LEDs, progress, belt and request flow, active lines). Nothing here seeks a film or changes progress.
import { quadToMatrix3d } from "./journeyPath";

const MAX_LIVE = 12;
const area = row => (row ? Math.abs((row[0] * row[3] - row[2] * row[1]) + (row[2] * row[5] - row[4] * row[3]) + (row[4] * row[7] - row[6] * row[5]) + (row[6] * row[1] - row[0] * row[7])) / 2 : 0);
const STATION = { RESTORE: "#61d9f2", BUILD: "#f2b45f", TEST: "#7fe08c", PACKAGE: "#b79cf5", REVIEW: "#7fe08c", TAG: "#7fe08c" };

// LED fields for the rack fronts, matching the rendered bezels (2U rows every 8.9 cm, LEDs every 3 cm in the right
// part of each 60 cm bezel); two random fields blink in turn, so the racks keep working after the scroll stops.
let ledTiles = null;
function ledTile(seed) {
  const c = document.createElement("canvas");
  c.width = 240; c.height = 190;
  // A CPU canvas: toDataURL on a GPU canvas forces a read-back (measured: a 0.43 s stall while films were loading).
  const ctx = c.getContext("2d", { willReadFrequently: true });
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let row = 0; row < 21; row++) {
    for (let bezel = 0; bezel < 4; bezel++) {
      for (let k = 0; k < 5; k++) {
        if (rand() > 0.42) continue;
        const r = rand();
        ctx.fillStyle = r < 0.72 ? "#5dff8c" : r < 0.86 ? "#58d6ff" : "#ffb04a";
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 2.5;
        ctx.fillRect(bezel * 60 + 42.5 + k * 3, row * 8.9 + 3.9, 1.5, 1.4);
      }
    }
  }
  return c.toDataURL("image/png");
}

// Small surfaces (a monitor is 62 × 39 cm) get a larger layout box, so their content rasterises crisply.
const boxOf = anchor => {
  const k = Math.max(1, Math.ceil(240 / Math.max(anchor.base[0], anchor.base[1])));
  return [anchor.base[0] * k, anchor.base[1] * k];
};

function contentFor(anchor) {
  const el = document.createElement("div");
  el.className = `anc anc-${anchor.kind}`;
  const [w, h] = boxOf(anchor);
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  if (anchor.kind === "leds") {
    ledTiles ??= [ledTile(11), ledTile(977), ledTile(30011)];
    el.style.setProperty("--led-a", `url(${ledTiles[0]})`);
    el.style.setProperty("--led-b", `url(${ledTiles[1]})`);
    el.style.setProperty("--led-c", `url(${ledTiles[2]})`);
    el.style.setProperty("--led-delay", `${(-Math.random() * 3).toFixed(2)}s`);
    el.innerHTML = "<i></i>";
  } else if (anchor.kind === "progress") {
    el.style.setProperty("--accent", STATION[anchor.content] ?? "#f5f5f0");
    el.style.setProperty("--offset", `${-["RESTORE", "BUILD", "TEST", "PACKAGE"].indexOf(anchor.content) * 1.3}s`);
    el.innerHTML = "<i></i>";
  } else if (anchor.kind === "panel") {
    el.style.setProperty("--offset", `${(-Math.random() * 5).toFixed(2)}s`);
    el.innerHTML = "<i class=\"anc-line\"></i><i class=\"anc-caret\"></i>";
  } else if (anchor.kind === "record") {
    el.innerHTML = "<i></i>";
    if (anchor.content === "hit") el.classList.add("anc-hit");
  } else if (anchor.kind === "index") {
    // The query's path through the index lights in order (root → branch → leaf); other nodes keep reading keys.
    el.classList.add(`anc-index-${anchor.content ?? "idle"}`);
    el.style.setProperty("--offset", `${(-Math.random() * 3).toFixed(2)}s`);
    el.innerHTML = "<i></i>";
  } else if (anchor.kind === "pages") {
    el.style.setProperty("--offset", `${(-Math.random() * 4).toFixed(2)}s`);
    el.innerHTML = "<i></i>";
  } else if (anchor.kind === "json") {
    el.innerHTML = "<i class=\"anc-line\"></i><i class=\"anc-caret\"></i>";
  } else if (anchor.kind === "cursor") {
    el.innerHTML = "<svg class=\"anc-pointer\" viewBox=\"0 0 12 18\" aria-hidden=\"true\"><path d=\"M1 1v14l3.6-3.4 2.6 5.6 2.2-1-2.6-5.4H12z\"/></svg>";
  } else {
    el.innerHTML = "<i></i>";
  }
  return el;
}

export function createSceneAnchors(container, { onReady } = {}) {
  if (!container) return { update() {}, dispose() {} };
  const films = new Map();      // scene -> { key, layer, items: [{ el, anchor, shown }], data }
  let disposed = false;

  const load = (scene, player) => {
    const key = `${player.base}/${player.variant}`;
    const entry = films.get(scene);
    if (entry?.key === key) return entry;
    entry?.layer.remove();
    const layer = document.createElement("div");
    layer.className = "cte-anchor-film";
    layer.dataset.scene = scene;
    container.appendChild(layer);
    const next = { key, layer, items: [], data: null, last: "" };
    films.set(scene, next);
    // The HD tier shares the base frames' camera and aspect, so both tiers use the base folder's surfaces.
    fetch(`${player.base}/${player.variant.replace(/-hd$/, "")}/anchors.json`).then(res => (res.ok ? res.json() : null)).then(data => {
      if (disposed || films.get(scene) !== next || !data?.anchors) return;
      next.data = data;
      for (const anchor of data.anchors) {
        const el = contentFor(anchor);
        el.style.display = "none";
        layer.appendChild(el);
        next.items.push({ el, anchor, box: boxOf(anchor), shown: false });
      }
      layer.dataset.anchors = String(next.items.length);
      onReady?.();            // position them now, even if the visitor is not scrolling
    }).catch(() => { /* the film simply carries no live surfaces */ });
    return next;
  };

  return {
    // films: [{ scene, player, opacity }] in stacking order.
    update(list) {
      if (disposed) return;
      for (const { scene, player, opacity } of list) {
        const entry = player?.ready && player.variant ? load(scene, player) : films.get(scene);
        if (!entry) continue;
        const visible = opacity > 0.01 && entry.data && player.drawn >= 0;
        // A custom property read by each surface (no group opacity layer over the whole film area).
        const alpha = visible ? opacity.toFixed(3) : "0";
        if (entry.alpha !== alpha) { entry.alpha = alpha; entry.layer.style.setProperty("--film-alpha", alpha); }
        // A film that is not on screen keeps no surfaces in the layer tree at all.
        const display = visible ? "" : "none";
        if (entry.layer.style.display !== display) entry.layer.style.display = display;
        if (!visible) continue;
        const frame = player.drawn;
        const { scale, ox, oy, iw, ih } = player.fit();
        const key = `${frame}|${ox.toFixed(1)}|${oy.toFixed(1)}|${scale.toFixed(4)}|${entry.items.length}`;
        if (key === entry.last) continue;
        entry.last = key;
        entry.layer.dataset.frame = String(frame);
        // Bounded work: only the largest surfaces on screen carry live content in any one frame.
        const shown = new Set(entry.items.map((item, i) => [i, area(item.anchor.rows[frame])]).filter(([, a]) => a > 0)
          .sort((a, b) => b[1] - a[1]).slice(0, MAX_LIVE).map(([i]) => i));
        for (const [index, item] of entry.items.entries()) {
          const row = shown.has(index) ? item.anchor.rows[frame] : 0;
          if (!row) {
            if (item.shown) { item.el.style.display = "none"; item.shown = false; }
            continue;
          }
          const quad = [0, 1, 2, 3].map(i => [ox + row[2 * i] * iw * scale, oy + row[2 * i + 1] * ih * scale]);
          item.el.style.transform = quadToMatrix3d(item.box[0], item.box[1], quad, 1000);
          if (!item.shown) { item.el.style.display = ""; item.shown = true; }
        }
      }
    },
    dispose() {
      disposed = true;
      for (const entry of films.values()) entry.layer.remove();
      films.clear();
    },
  };
}
