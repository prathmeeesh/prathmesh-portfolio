// The one ambient scheduler: elapsed-time life for chapters 01–09 on top of the scroll-positioned scene.
// The director owns scroll, progress and the films; this module never seeks a film, never changes progress and never
// draws on a film canvas. It runs a single rAF loop only while ambient motion is allowed (visible, not paused, not
// reduced, ambient enabled, no data saver) and stops as soon as its layers have faded out.
import { CHAPTER_SCENES, MOTION_LAYERS } from "./environments/scenes";

const clamp01 = x => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => { const v = clamp01((x - a) / (b - a)); return v * v * (3 - 2 * v); };

// Layer weights at progress t; the last 30% of a chapter blends into the next, so layers never pop on a boundary.
export function motionMix(t) {
  const i = Math.max(0, Math.min(CHAPTER_SCENES.length - 1, Math.floor(t)));
  const next = CHAPTER_SCENES[Math.min(CHAPTER_SCENES.length - 1, i + 1)];
  const k = t >= CHAPTER_SCENES.length ? 0 : smoothstep(0.7, 1, t - i);
  const mix = {};
  for (const key of MOTION_LAYERS) mix[key] = (CHAPTER_SCENES[i].motion[key] ?? 0) * (1 - k) + (next.motion[key] ?? 0) * k;
  return mix;
}

// Studio camera breathing (px and scale), a pure function of elapsed seconds.
export function driftAt(seconds) {
  const w = 2 * Math.PI;
  return {
    x: 7 * Math.sin(w * seconds / 23),
    y: 4 * Math.sin(w * seconds / 31 + 1.3),
    s: 1 + 0.009 * (0.5 + 0.5 * Math.sin(w * seconds / 27 + 0.4)),
  };
}

function noiseTile(size, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const img = ctx.createImageData(size, size);
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rand();
    const lit = v > 0.55 ? Math.round(255 * (v - 0.55) / 0.45) : 0;   // sparse cells: activity, not a wash
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = lit;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Quality tiers with hysteresis: 2 = full, 1 = reduced resolution and rate, 0 = emitter layer off (CSS motion stays).
// The light moves slowly (its fastest rhythm is under 1 Hz), so 24 fps is visually continuous.
const TIERS = [{ scale: 0, fps: 0 }, { scale: 0.2, fps: 15 }, { scale: 0.28, fps: 24 }];

export function createAmbientScene({ root, canvas, camera, initialTier = 2 }) {
  if (!root || !canvas) return { update() {}, dispose() {} };
  const out = canvas.getContext("2d");
  const tiles = [noiseTile(24, 7), noiseTile(24, 1031), noiseTile(24, 92821)];
  let patterns = null;
  let tier = initialTier;
  let running = false;
  let raf = 0;
  let disposed = false;
  let elapsed = 0;          // seconds of ambient time (advances only while allowed)
  let last = 0;
  let sinceDraw = 1;
  let level = 0;            // emitter layer intensity, 0–1
  let mask = null;          // { bmp, frame, player }: the emitter map of the frame on screen
  let pending = null;       // { url, controller }
  let state = { t: 0, film: null };
  const intervals = [];
  let goodFor = 0;
  root.dataset.ambientTier = String(tier);

  const allowed = () => root.dataset.ambientRunning === "true";

  const applyDrift = () => {
    if (!camera) return;
    const weight = state.studio ?? 0;
    if (weight <= 0.001) { if (camera.style.transform) camera.style.transform = ""; return; }
    const d = driftAt(elapsed);
    camera.style.transform = `translate3d(${(d.x * weight).toFixed(2)}px,${(d.y * weight).toFixed(2)}px,0) scale(${(1 + (d.s - 1) * weight).toFixed(5)})`;
  };

  const size = () => {
    const { scale } = TIERS[tier];
    return { w: Math.max(2, Math.round(window.innerWidth * scale)), h: Math.max(2, Math.round(window.innerHeight * scale)) };
  };

  // The light sources of the frame on screen come from its precomputed emitter map (Scripts/emitter-maps.py): one
  // ~6 KB image per settled frame, decoded off the main thread. Nothing is read back from the GPU.
  const maskUrl = player => {
    const emit = player?.manifest?.emit;
    if (!emit || !player.variant || player.drawn < 0) return null;
    return `${player.base}/${player.variant}/${emit.pattern.replace("{frame}", String(player.drawn).padStart(player.manifest.pad ?? 4, "0"))}`;
  };
  const requestMask = film => {
    const player = film.player;
    const url = maskUrl(player);
    if (!url || pending?.url === url) return;
    pending?.controller.abort();
    const controller = new AbortController();
    pending = { url, controller };
    const frame = player.drawn;
    fetch(url, { signal: controller.signal })
      .then(res => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then(blob => createImageBitmap(blob))
      .then(bmp => {
        if (disposed || pending?.url !== url) { bmp.close?.(); return; }
        mask?.bmp.close?.();
        mask = { bmp, frame, player };
        pending = null;
        if (!running && allowed()) start();
      })
      .catch(() => { if (pending?.url === url) pending = null; });
  };

  const draw = mix => {
    const { w, h } = size();
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; patterns = null; }
    if (!patterns) patterns = tiles.map(tile => out.createPattern(tile, "repeat"));
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.globalCompositeOperation = "source-over";
    out.globalAlpha = 1;
    out.clearRect(0, 0, w, h);
    out.globalCompositeOperation = "lighter";
    // Twinkle: three sparse cell fields fade in and out at unrelated rates, so every cell keeps its own rhythm.
    const cell = Math.max(2, Math.round(w / 220));
    for (let k = 0; k < patterns.length; k++) {
      const a = 0.5 + 0.5 * Math.sin(elapsed * (2.4 + k * 1.55) + k * 2.1);
      out.globalAlpha = mix.twinkle * a * a * a;
      out.setTransform(cell, 0, 0, cell, 0, 0);
      out.fillStyle = patterns[k];
      out.fillRect(0, 0, w / cell, h / cell);
    }
    out.setTransform(1, 0, 0, 1, 0, 0);
    // Flow: rings converging on the followed artifact (its exported per-frame position), else the frame centre.
    if (mix.flow > 0.01) {
      const p = state.film?.player?.packetAt(state.t);
      const k = w / window.innerWidth;
      const cx = (p?.x ?? window.innerWidth / 2) * k, cy = (p?.y ?? window.innerHeight * 0.55) * k;
      const R = Math.hypot(w, h);
      const g = out.createRadialGradient(cx, cy, 0, cx, cy, R);
      const stops = [];
      for (let r = 0; r < 5; r++) stops.push(((r / 5 - elapsed * 0.055) % 1 + 1) % 1);
      stops.sort((a, b) => a - b);
      g.addColorStop(0, "rgba(255,255,255,0)");
      for (const s of stops) {
        if (s > 0.045) g.addColorStop(s - 0.045, "rgba(255,255,255,0)");
        g.addColorStop(s, "rgba(255,255,255,1)");
        if (s < 0.955) g.addColorStop(Math.min(0.999, s + 0.045), "rgba(255,255,255,0)");
      }
      out.globalAlpha = mix.flow * 0.9;
      out.fillStyle = g;
      out.fillRect(0, 0, w, h);
    }
    // Scan: a soft refresh band moving down across lit panels.
    if (mix.scan > 0.01) {
      const y = ((elapsed * 0.06) % 1.4 - 0.2) * h;
      const g = out.createLinearGradient(0, y - h * 0.09, 0, y + h * 0.09);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
      out.globalAlpha = mix.scan * 0.7;
      out.fillStyle = g;
      out.fillRect(0, 0, w, h);
    }
    out.globalAlpha = 1;
    out.globalCompositeOperation = "destination-in";
    const player = mask.player;
    const fit = player.fit();
    const k = w / (player.size.w || window.innerWidth);
    out.drawImage(mask.bmp, fit.ox * k, fit.oy * k, fit.iw * fit.scale * k, fit.ih * fit.scale * k);
    // Daylight: window light drifting across the library (not tied to emitters).
    if (mix.daylight > 0.01) {
      out.globalCompositeOperation = "source-over";
      const cx = w * (0.62 + 0.18 * Math.sin(elapsed / 19)), cy = h * (0.3 + 0.08 * Math.sin(elapsed / 13 + 1));
      const g = out.createRadialGradient(cx, cy, 0, cx, cy, w * 0.75);
      g.addColorStop(0, "rgba(255,214,160,0.55)"); g.addColorStop(1, "rgba(255,214,160,0)");
      out.globalAlpha = mix.daylight * (0.16 + 0.1 * Math.sin(elapsed / 7.3));
      out.fillStyle = g;
      out.fillRect(0, 0, w, h);
    }
    out.globalAlpha = 1;
    out.globalCompositeOperation = "source-over";
  };

  // Frame-time watchdog with hysteresis, measured only while the visitor is not scrolling: step down after three
  // consecutive windows whose 90th-percentile frame misses ~40 fps (the page is no longer holding its display rate),
  // step back up after ~8 s of good frames.
  // Stalls over 250 ms (background tab, garbage collection) say nothing about sustained cost and are ignored.
  let slowWindows = 0;
  const watch = dt => {
    if (dt > 250) return;
    intervals.push(dt);
    if (intervals.length < 60) return;
    const sorted = intervals.splice(0).sort((a, b) => a - b);
    const p90 = sorted[Math.floor(sorted.length * 0.9)];
    if (p90 > 25) { slowWindows++; goodFor = 0; } else { slowWindows = 0; goodFor += sorted.reduce((s, v) => s + v, 0); }
    if (slowWindows >= 3 && tier > 0) { tier--; slowWindows = 0; root.dataset.ambientTier = String(tier); }
    else if (goodFor > 8000 && tier < initialTier && p90 < 18) { tier++; goodFor = 0; root.dataset.ambientTier = String(tier); }
  };

  const tick = now => {
    raf = 0;
    if (disposed) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    const live = allowed();
    if (live) { elapsed += dt; if (dt) watch(dt * 1000); }
    const film = state.film;
    const fresh = mask && film && mask.player === film.player && mask.frame === film.player.drawn;
    if (live && tier > 0 && film && !fresh && level < 0.02) requestMask(film);
    const ready = mask && film && mask.player === film.player && mask.frame === film.player.drawn;
    const target = live && tier > 0 && ready ? clamp01((film.alpha - 0.5) * 2) : 0;
    // Quick fade out (the frame is about to change), slower fade in (the scene settles into life).
    level += (target - level) * (1 - Math.exp(-dt / (target > level ? 0.45 : 0.08)));
    if (Math.abs(target - level) < 0.004) level = target;
    applyDrift();
    sinceDraw += dt;
    const fps = TIERS[tier].fps || 30;
    // Drawing (the time animation) happens only while motion is allowed: on pause, scroll or a hidden page the light
    // freezes at once and only its opacity fades out.
    if (live && level > 0 && mask && sinceDraw >= 1 / fps - 0.004) {
      sinceDraw = 0;
      draw(motionMix(state.t));
    }
    canvas.style.opacity = level.toFixed(3);
    const needed = live || level > 0;
    if (needed) raf = requestAnimationFrame(tick); else { running = false; last = 0; }
  };

  const start = () => { if (!running && !disposed) { running = true; last = 0; raf = requestAnimationFrame(tick); } };
  const observer = new MutationObserver(() => { if (allowed()) start(); else if (level > 0) start(); });
  observer.observe(root, { attributes: true, attributeFilter: ["data-ambient-running"] });
  if (allowed()) start();

  return {
    // Called by the director on every render: progress, the dominant film and the studio weight.
    update(next) {
      state = next;
      applyDrift();
      if (!running && (allowed() || level > 0)) start();
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (camera) camera.style.transform = "";
      canvas.style.opacity = "0";
      pending?.controller.abort();
      mask?.bmp.close?.();
      mask = null;
    },
  };
}
