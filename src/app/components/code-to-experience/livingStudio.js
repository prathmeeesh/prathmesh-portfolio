// The living studio (B2) is ambient, never story: it plays only while the ambient controller allows motion (not
// paused, hidden, reduced motion, data saver or mid-scroll) and the studio is on screen (the director's
// data-studio-live). It never reads or writes scroll progress and runs no animation loop: the browser decodes the
// video; this module only reacts to attribute and media events. Sources attach on first need, so reduced-motion
// visits and professional deep links never download them. Fallbacks: full loop (WebM, then MP4) → screen-only
// layer → the graded poster that is always underneath.
import { LIVING_STUDIO } from './environments/scenes';

// On capable devices the loop keeps playing through a scroll (V5: no freeze while the photograph zooms); elsewhere it
// waits for the scroll to settle, as before.
export function livingWanted({ ambientRunning, ambientSettled = false, capable = false, studioLive, hidden, lowData }) {
  return Boolean((ambientRunning || (capable && ambientSettled)) && studioLive && !hidden && !lowData);
}

// Ordered candidates for one element; types the browser cannot play are skipped up front.
export function candidates(set, canPlay) {
  return [["webm", 'video/webm; codecs="vp9"'], ["mp4", 'video/mp4; codecs="avc1.640028"']]
    .filter(([key, type]) => set[key] && canPlay(type) !== "").map(([key]) => set[key]);
}

export function createLivingStudio(root, { full, screen, environment = window } = {}) {
  const doc = environment.document;
  const compact = environment.matchMedia("(max-width: 800px)");
  const connection = environment.navigator?.connection;
  const lowData = Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType || "");
  const capable = (environment.navigator?.hardwareConcurrency || 4) >= 8 && (environment.navigator?.deviceMemory ?? 8) >= 8;
  const elements = [["full", full], ["screen", screen]].filter(([, el]) => el);
  let stage = 0;            // index into elements; past the end = poster only
  let queue = [];           // remaining source URLs for the current element
  let attachedKey = null;   // which variant the current element holds
  let disposed = false;

  const current = () => elements[stage]?.[1] ?? null;
  const sourceSet = () => elements[stage]?.[0] === "full" ? LIVING_STUDIO.video[compact.matches ? "mobile" : "desktop"] : LIVING_STUDIO.screenLayer;
  const keyFor = () => elements[stage]?.[0] === "full" ? (compact.matches ? "mobile" : "desktop") : "screen";
  const status = value => { if (root.dataset.studio !== value) root.dataset.studio = value; };
  const release = video => {
    if (!video) return;
    video.pause();
    delete video.dataset.ready;
    if (video.hasAttribute("src")) { video.removeAttribute("src"); video.load(); }
  };
  const attachNext = video => {
    const src = queue.shift();
    if (!src) return false;
    video.src = src;
    root.dataset.studioSource = src.split("/").pop();
    return true;
  };

  const update = () => {
    if (disposed) return;
    const video = current();
    const want = video && livingWanted({
      ambientRunning: root.dataset.ambientRunning === "true", ambientSettled: root.dataset.ambientSettled === "true", capable,
      studioLive: root.dataset.studioLive === "true", hidden: doc.hidden, lowData,
    });
    if (!video) { status("poster"); return; }
    if (!want) { video.pause(); status(video.dataset.ready ? "paused" : "poster"); return; }
    if (attachedKey !== keyFor()) {
      release(video);
      queue = candidates(sourceSet(), type => video.canPlayType(type));
      attachedKey = keyFor();
      if (!attachNext(video)) return fallBack();
    }
    status(video.dataset.ready ? "playing" : "loading");
    video.play()?.catch?.(() => { /* autoplay refused or interrupted: the poster stays, the next state change retries */ });
  };

  // Every candidate of this element failed: try its next source, then the next element, then the poster alone.
  function fallBack() {
    const video = current();
    if (video && attachNext(video)) { video.play()?.catch?.(() => {}); return; }
    release(video);
    stage += 1;
    attachedKey = null;
    root.dataset.studioMode = elements[stage]?.[0] ?? "poster";
    update();
  }

  const listeners = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); listeners.push([target, type, fn, opts]); };
  for (const [, video] of elements) {
    video.muted = true; video.defaultMuted = true; video.playsInline = true;   // autoplay policy, set as properties
    on(video, "playing", () => { if (video === current()) { video.dataset.ready = "true"; status("playing"); } });
    on(video, "error", () => { if (video === current() && video.hasAttribute("src")) fallBack(); });
  }
  const observer = new environment.MutationObserver(update);
  observer.observe(root, { attributes: true, attributeFilter: ["data-ambient-running", "data-ambient-settled", "data-studio-live"] });
  on(doc, "visibilitychange", update);
  on(compact, "change", update);   // a different variant attaches on the next update
  root.dataset.studioMode = elements[0]?.[0] ?? "poster";
  update();

  return {
    update,
    dispose() {
      disposed = true;
      observer.disconnect();
      for (const [target, type, fn, opts] of listeners) target.removeEventListener(type, fn, opts);
      for (const [, video] of elements) release(video);
      delete root.dataset.studio;
    },
  };
}
