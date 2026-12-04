// Scroll-synced image-sequence players for the Blender-rendered environments.
// Three sequences share the scroll director: pipeline (source → Git → CI → data hall), runtime (request →
// ASP.NET Core → EF Core → SQL Server → JSON) and library (the Folio screen → the reader in a library).
// frame = round(local × (n − 1)) where local is chapter progress inside [tStart, tEnd] from each manifest.
// Frames are fetched as compressed blobs (keyframes first), decoded on demand into a small LRU of
// ImageBitmaps, and drawn with object-fit: cover onto one canvas per sequence. Nothing is drawn when idle.

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };

// The pipeline fades in once the rendered camera is already past the colour filter (frame 13, t ≈ 1.535), so
// the live editor and the rendered code panel are never superimposed at different scales.
export const SEQUENCE_FADE_IN = [1.53, 1.62];
// Each sequence hands over to the next with a short cross-fade; after the library pull-back the film ends and
// the portfolio chapters sit on the page's own background (no held backdrop, no placeholder geometry).
export const SEQUENCES = [
  { scene: "pipeline", fadeIn: SEQUENCE_FADE_IN, fadeOut: [3.93, 4.03], load: 0.5 },
  { scene: "runtime", fadeIn: [3.93, 4.03], fadeOut: [7.42, 7.52], load: 3.0 },
  { scene: "library", fadeIn: [7.42, 7.52], fadeOut: [8.72, 9.05], load: 6.4 },
];

const NEAR = 24; // frames around the playhead that are fetched immediately

export class SequencePlayer {
  // Three films share one page: each keeps at most 10 decoded frames (~37 MB at 1280×720) and fetches 4 at a time.
  constructor(canvas, { base = "/cinematic/pipeline", decodeWindow = 4, cacheSize = 10, concurrency = 4 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.base = base;
    this.decodeWindow = decodeWindow;
    this.cacheSize = cacheSize;
    this.concurrency = concurrency;
    this.manifest = null;
    this.variant = null;
    this.blobs = [];
    this.bitmaps = new Map(); // frame -> ImageBitmap (LRU via insertion order)
    this.decoding = new Map();
    this.activeDecodes = 0;
    this.failedFrames = new Set();
    this.epoch = 0;
    this.decodeEpoch = 0;
    this.controller = null;
    this.idleTasks = new Set();
    this.active = false;
    this.wanted = -1;
    this.dir = 1;          // direction of travel: decoding and fetching lean ahead of the playhead
    this.drawn = -1;
    this.stale = false;    // the picture on the canvas belongs to the previous variant (kept until the new one draws)
    this.switchSeq = 0;
    this.switchController = null;
    this.size = { w: 0, h: 0, dpr: 1 };
    this.disposed = false;
    this.onReady = null;
    this.maxDpr = 1.5;
    this.suspended = false;
    this.resumeWaiters = new Set();
  }

  configure({ maxDpr, cacheSize, decodeWindow, concurrency }) {
    Object.assign(this, { maxDpr, cacheSize, decodeWindow, concurrency });
    while (this.bitmaps.size > cacheSize) {
      const furthest = [...this.bitmaps.keys()].sort((a, b) => Math.abs(b - this.wanted) - Math.abs(a - this.wanted))[0];
      this.bitmaps.get(furthest)?.close?.();
      this.bitmaps.delete(furthest);
    }
  }

  wake() { for (const resume of this.resumeWaiters) resume(); this.resumeWaiters.clear(); }
  setSuspended(value) { this.suspended = value; if (!value) this.wake(); }
  waitForWork() {
    return this.active && !this.suspended || this.disposed ? Promise.resolve() : new Promise(resolve => this.resumeWaiters.add(resolve));
  }

  get ready() { return Boolean(this.manifest); }

  // True once a frame is on the canvas (resizing or releasing clears it): a film is never shown blank.
  get hasPicture() { return this.drawn >= 0; }

  // How far the picture on screen is from the wanted frame. A picture kept from the previous variant counts as no
  // picture of this variant at all, so every frame of the new variant is closer and replaces it.
  shownDistance() { return this.stale || this.drawn < 0 ? Infinity : Math.abs(this.drawn - this.wanted); }

  async load(variant) {
    if (this.variant === variant || this.disposed) return;
    this.switchSeq += 1;                 // supersedes a variant switch still waiting for its manifest
    this.switchController?.abort();
    this.variant = variant;
    this.reset();
    const epoch = this.epoch;
    this.controller = new AbortController();
    const signal = this.controller.signal;
    const res = await fetch(`${this.base}/${variant}/manifest.json`, { signal });
    if (!res.ok) throw new Error(`manifest ${res.status}`);
    const manifest = await res.json();
    if (this.disposed || this.epoch !== epoch) return;
    this.manifest = manifest;
    this.blobs = new Array(manifest.frames).fill(null);
    this.canvas.dataset.frames = String(manifest.frames);
    this.onReady?.();
    this.fetchAll(variant, epoch, signal);
  }

  reset(keepPicture = false) {
    this.epoch += 1;
    this.decodeEpoch += 1;
    this.controller?.abort();
    this.wake();
    for (const cancel of this.idleTasks) cancel();
    this.idleTasks.clear();
    this.decoding.clear();
    this.failedFrames.clear();
    this.active = false;
    for (const bmp of this.bitmaps.values()) bmp.close?.();
    this.bitmaps.clear();
    this.blobs = [];
    this.manifest = null;
    this.wanted = -1;
    delete this.canvas.dataset.loaded;
    delete this.canvas.dataset.frames;
    if (keepPicture && this.drawn >= 0) { this.stale = true; return; }
    this.drawn = -1;
    this.stale = false;
    delete this.canvas.dataset.frame;
  }

  // Changes tier (HD ⇄ standard) or orientation without a blank canvas or a reset scroll position: the current picture
  // stays on screen until the new variant's frame for the same position is decoded and drawn. Only one variant's frames
  // are ever held (the previous ones are released when the new manifest arrives); a response for a superseded request
  // is dropped; if the new manifest cannot be loaded the current variant simply stays.
  async switchVariant(variant) {
    if (this.disposed || this.variant === variant) return;
    if (!this.manifest) return this.load(variant);
    const seq = ++this.switchSeq;
    this.switchController?.abort();
    const controller = new AbortController();
    this.switchController = controller;
    let manifest;
    try {
      const res = await fetch(`${this.base}/${variant}/manifest.json`, { signal: controller.signal });
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      manifest = await res.json();
    } catch (error) {
      if (this.disposed || seq !== this.switchSeq) return;
      throw error;
    }
    if (this.disposed || seq !== this.switchSeq) return;
    const { active, wanted } = this;
    this.reset(true);
    this.variant = variant;
    this.manifest = manifest;
    this.blobs = new Array(manifest.frames).fill(null);
    this.canvas.dataset.frames = String(manifest.frames);
    this.controller = new AbortController();
    this.active = active;
    this.onReady?.();
    this.fetchAll(variant, this.epoch, this.controller.signal);
    if (active && wanted >= 0) this.request(Math.min(wanted, manifest.frames - 1));
  }

  // Keyframes first (every 32, 16, 8 … frames) so any scroll position has a nearby frame quickly.
  order(n) {
    const seen = new Set();
    const list = [];
    for (let step = 32; step >= 1; step = step / 2) {
      for (let f = 0; f < n; f += step) if (!seen.has(f)) { seen.add(f); list.push(f); }
      if (!seen.has(n - 1)) { seen.add(n - 1); list.push(n - 1); }
    }
    return list;
  }

  async fetchAll(variant, epoch, signal) {
    const { frames, pad = 4, pattern = "{frame}.webp" } = this.manifest;
    const queue = this.order(frames);
    // Frames near the playhead first; everything further away is fetched in idle time, so a cold first scrub does not
    // compete with decoding and drawing (diagnosis: stalls overlapped GPU-process and decode work while ~700
    // responses arrived during one scrub).
    const idle = () => new Promise(resolve => {
      const supported = Boolean(window.requestIdleCallback);
      const cancel = () => { if (supported) window.cancelIdleCallback(id); else clearTimeout(id); finish(); };
      const finish = () => { this.idleTasks.delete(cancel); resolve(); };
      const id = supported ? window.requestIdleCallback(finish, { timeout: 700 }) : setTimeout(finish, 60);
      this.idleTasks.add(cancel);
    });
    // Frames behind the direction of travel count double: a forward scrub fetches what it is about to show.
    const cost = f => { const d = (f - this.wanted) * this.dir; return d >= 0 ? d : -2 * d; };
    const next = async () => {
      if (this.wanted >= 0) {
        let best = -1;
        for (let i = 0; i < queue.length; i++) if (cost(queue[i]) <= NEAR && (best < 0 || cost(queue[i]) < cost(queue[best]))) best = i;
        if (best >= 0) return queue.splice(best, 1)[0];
      }
      await idle();
      return queue.shift();
    };
    const worker = async () => {
      while (queue.length && !this.disposed && this.epoch === epoch) {
        await this.waitForWork();
        if (signal.aborted || this.disposed || this.epoch !== epoch) break;
        const f = await next();
        if (f === undefined || signal.aborted || this.disposed || this.epoch !== epoch) break;
        if (!this.active || this.suspended) { queue.unshift(f); continue; }
        this.inflight = (this.inflight || 0) + 1;
        this.canvas.dataset.inflight = String(this.inflight);
        try {
          const name = pattern.replace("{frame}", String(f).padStart(pad, "0"));
          const res = await fetch(`${this.base}/${variant}/${name}`, { signal });
          if (!res.ok) continue;
          const blob = await res.blob();
          if (this.disposed || this.epoch !== epoch) return;
          this.blobs[f] = blob;
          // A newly arrived frame may be closer to the wanted one than what is on screen.
          if (this.active && Math.abs(f - this.wanted) < this.shownDistance()) this.request(this.wanted);
        } catch { /* network hiccup: the nearest available frame keeps showing */ }
        finally { this.inflight -= 1; this.canvas.dataset.inflight = String(this.inflight); }
      }
    };
    await Promise.all(Array.from({ length: this.concurrency }, worker));
    if (!this.disposed && this.epoch === epoch) this.canvas.dataset.loaded = "true";
  }

  frameFor(t) {
    const m = this.manifest;
    return Math.round(clamp01((t - m.tStart) / (m.tEnd - m.tStart)) * (m.frames - 1));
  }

  nearest(target, have) {
    for (let d = 0; d < this.manifest.frames; d++) {
      if (have(target - d)) return target - d;
      if (have(target + d)) return target + d;
    }
    return -1;
  }

  // The canvas holds a frame at the film's own resolution and CSS (object-fit: cover) scales it on the compositor, so
  // every draw is a straight copy. Measured: scaling each frame into a viewport-sized canvas cost page frames while
  // scrubbing, for no detail (the frames are 1280 × 720 / 540 × 960). `size` keeps the viewport for fit().
  resize(vw, vh) {
    const w = this.manifest?.width ?? 1, h = this.manifest?.height ?? 1;
    if (this.size.w !== vw || this.size.h !== vh) this.size = { w: vw, h: vh, dpr: 1 };
    // A picture kept across a variant switch is not cleared here: draw() resizes the canvas with the first new frame.
    if (!this.stale && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.drawn = -1;
    }
  }

  // object-fit: cover mapping from frame pixels to viewport pixels.
  fit() {
    const { width: iw, height: ih } = this.manifest;
    const { w, h } = this.size;
    const scale = Math.max(w / iw, h / ih);
    return { scale, ox: (w - iw * scale) / 2, oy: (h - ih * scale) / 2, iw, ih };
  }

  // Rendered artifact on screen (from the Blender camera projection) at progress t: centre and radius in px.
  packetAt(t) {
    if (!this.manifest) return null;
    const row = this.manifest.packet?.[this.frameFor(t)];
    if (!row || !row[3]) return null;
    const { scale, ox, oy, iw, ih } = this.fit();
    return { x: ox + row[0] * iw * scale, y: oy + row[1] * ih * scale, r: (row[4] ?? 0) * ih * scale };
  }

  seek(t) {
    if (!this.manifest) return;
    this.active = true;
    this.wake();
    this.request(this.frameFor(t));
  }

  request(frame) {
    if (!this.active || !this.manifest || frame < 0 || this.disposed) return;
    if (this.wanted >= 0 && frame !== this.wanted) this.dir = frame > this.wanted ? 1 : -1;
    this.wanted = frame;
    if (this.bitmaps.has(frame)) { this.draw(frame); }
    else {
      // The previous picture stays until a closer one is decoded. Prefer a decoded frame between what is shown and
      // what is wanted, so the picture never runs ahead of the scroll and then steps back.
      let fallback = -1;
      if (this.drawn >= 0) {
        const lo = Math.min(this.drawn, frame), hi = Math.max(this.drawn, frame);
        for (const f of this.bitmaps.keys()) if (f >= lo && f <= hi && (fallback < 0 || Math.abs(f - frame) < Math.abs(fallback - frame))) fallback = f;
      }
      if (fallback < 0) fallback = this.nearest(frame, f => this.bitmaps.has(f));
      if (fallback >= 0 && (fallback !== this.drawn || this.stale)) this.draw(fallback);
      this.decode(frame);
    }
    // Pre-decode ahead of the playhead (and a little behind, for a quick reverse). Only two decodes run at once, so
    // the wanted frame and the next ones always come first; the rest start as those finish.
    const ahead = this.decodeWindow + 2, behind = Math.max(1, this.decodeWindow >> 1);
    for (let d = 1; d <= ahead; d++) { this.decode(frame + d * this.dir); if (d <= behind) this.decode(frame - d * this.dir); }
  }

  async decode(frame) {
    if (!this.active || !this.manifest || this.disposed || frame < 0 || frame >= this.manifest.frames) return;
    // A bounded cache alone did not bound simultaneous native image decodes.
    if (this.activeDecodes >= 2 || this.failedFrames.has(frame) || this.bitmaps.has(frame) || this.decoding.has(frame)) return;
    let blob = this.blobs[frame];
    if (!blob) {
      // Not downloaded yet: decode the nearest downloaded frame instead (keeps the picture close).
      const alt = this.nearest(frame, f => f >= 0 && f < this.blobs.length && this.blobs[f] && !this.failedFrames.has(f) && !this.bitmaps.has(f) && !this.decoding.has(f));
      if (alt < 0 || Math.abs(alt - frame) > 32) return;
      frame = alt;
      blob = this.blobs[alt];
    }
    const ticket = { epoch: this.epoch, decodeEpoch: this.decodeEpoch };
    this.decoding.set(frame, ticket);
    this.activeDecodes += 1;
    try {
      const bmp = await createImageBitmap(blob);
      if (this.disposed || !this.active || !this.manifest || ticket.epoch !== this.epoch || ticket.decodeEpoch !== this.decodeEpoch) { bmp.close?.(); return; }
      this.bitmaps.set(frame, bmp);
      while (this.bitmaps.size > this.cacheSize) {
        // Evict the decoded frame furthest from the one we want (frames behind the direction of travel go first).
        let worst = -1, worstDist = -1;
        for (const f of this.bitmaps.keys()) { const d = (f - this.wanted) * this.dir, dd = d >= 0 ? d : -1.5 * d; if (dd > worstDist) { worst = f; worstDist = dd; } }
        this.bitmaps.get(worst)?.close?.();
        this.bitmaps.delete(worst);
      }
      if (frame === this.wanted || Math.abs(frame - this.wanted) < this.shownDistance()) this.draw(frame);
    } catch {
      if (ticket.epoch === this.epoch) this.failedFrames.add(frame);
      // Keep the last valid picture or HTML fallback; malformed images must not reject unhandled.
    } finally {
      if (this.decoding.get(frame) === ticket) this.decoding.delete(frame);
      this.activeDecodes -= 1;
      if (!this.disposed && this.active) this.request(this.wanted);
    }
  }

  draw(frame) {
    const bmp = this.bitmaps.get(frame);
    if (!bmp || (frame === this.drawn && !this.stale)) return;
    // Resizing clears the canvas, so it happens in the same task as the draw that replaces the picture (no blank frame).
    const { width, height } = this.manifest ?? {};
    if (width && (this.canvas.width !== width || this.canvas.height !== height)) { this.canvas.width = width; this.canvas.height = height; }
    this.ctx.drawImage(bmp, 0, 0, this.canvas.width, this.canvas.height);
    this.stale = false;
    const first = this.drawn < 0;
    this.drawn = frame;
    if (first) this.onFirstPicture?.();
    else this.onDraw?.();
    this.canvas.dataset.frame = String(frame);
    this.canvas.dataset.decoded = String(this.bitmaps.size);
    this.canvas.dataset.wanted = String(this.wanted);
  }

  // Frees decoded frames while the film is off screen; the canvas keeps its last picture until the next draw.
  release() {
    if (!this.active && !this.bitmaps.size) return;
    this.active = false;
    this.decodeEpoch += 1;
    for (const bmp of this.bitmaps.values()) bmp.close?.();
    this.bitmaps.clear();
    this.drawn = -1;
    this.stale = false;
    this.canvas.width = this.canvas.height = 1;
    this.size = { w: 0, h: 0, dpr: 1 };
  }

  dispose() {
    this.disposed = true;
    this.switchController?.abort();
    this.onReady = null;
    this.onFirstPicture = null;
    this.onDraw = null;
    this.reset();
  }
}

export function sequenceOpacity(t, seq = SEQUENCES[0]) {
  return smooth(...seq.fadeIn, t) * (1 - smooth(...seq.fadeOut, t));
}

// Whether a sequence should be drawing (visible, or about to be, so its first visible frame is already on canvas).
export function sequenceActive(t, seq) {
  return t > seq.fadeIn[0] - 0.25 && t < seq.fadeOut[1] + 0.05;
}

// Films are stacked in order (each later film above the earlier one). While a film fades in over the previous one, the
// previous film stays opaque underneath (its opacity + the incoming opacity, capped at 1), so a cross-fade is a true
// dissolve between two pictures in both directions, never a dip towards the black page behind them.
export function layeredOpacities(alphas, ready = alphas.map(() => true)) {
  return alphas.map((alpha, i) => {
    const next = alphas[i + 1] ?? 0;
    return alpha > 0 && next > 0 && ready[i + 1] ? Math.min(1, alpha + next) : alpha;
  });
}
