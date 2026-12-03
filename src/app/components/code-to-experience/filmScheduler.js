// Adaptive film scheduling: the base film presents the latest-needed frame on every display frame, and only under
// measured frame-pacing pressure during fast scrubbing does it present on every second display frame (still the
// latest-needed frame, so no lag builds up). The display interval is measured, not assumed, so 60, 90 and 120 Hz
// displays are judged against their own refresh. Hysteresis keeps it from flickering between the two modes.
// `fixed` keeps one presentation per display frame (the comparison baseline for measurements).
export function createFilmScheduler({ fixed = false } = {}) {
  const intervals = [];
  let last = 0;
  let stride = 1;
  let holdUntil = 0;
  let tick = 0;
  return {
    // time: rAF timestamp of this render; step: film frames the scroll advanced since the previous render.
    // Returns whether the film should present a new frame now.
    frame(time, step) {
      const dt = last ? time - last : 0;
      last = time;
      if (dt > 250) { intervals.length = 0; return true; }        // an idle gap, not a frame interval
      if (dt > 0) { intervals.push(dt); if (intervals.length > 48) intervals.shift(); }
      if (fixed || intervals.length < 8) return true;
      const sorted = [...intervals].sort((a, b) => a - b);
      const display = sorted[Math.floor(sorted.length * 0.25)];   // the refresh interval the device achieves
      const recent = intervals.slice(-12);
      const missed = recent.filter(v => v > display * 1.6).length;
      // Measured (V5): at a typical wheel speed (~3 film frames per display frame) halving gave no pacing gain and
      // only added skipped frames; on fast flings (4 or more) it removed most slow frames and long tasks.
      const speed = Math.abs(step);
      if (stride === 1 && speed >= 4 && missed >= 3) { stride = 2; holdUntil = time + 600; }
      else if (stride === 2 && time > holdUntil && (missed <= 1 || speed < 3)) stride = 1;
      tick++;
      return stride === 1 || tick % 2 === 0;
    },
    get stride() { return stride; },
    reset() { last = 0; intervals.length = 0; stride = 1; },
  };
}
