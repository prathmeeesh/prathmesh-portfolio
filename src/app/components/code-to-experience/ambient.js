// Event-owned compositor animation. One scroll-settle timeout; no repeating timer, RAF loop or film seeking.
export function ambientAllowed({ hidden, reduced, paused, scene, scrolling = false, disabled = false, saveData = false }) {
  return !hidden && !reduced && !paused && !scrolling && !disabled && !saveData && Number(scene) >= 0 && Number(scene) < 9;
}

export const SETTLE_MS = 300;

export function createAmbientController(root, environment = {}) {
  const doc = environment.document ?? document;
  const media = environment.media ?? matchMedia('(prefers-reduced-motion: reduce)');
  const Observer = environment.MutationObserver ?? MutationObserver;
  let disposed = false;
  let scrolling = false;
  let settleTimer;
  const update = () => {
    if (disposed) return;
    const state = {
      hidden: doc.hidden, reduced: media.matches,
      paused: root.dataset.motion === 'paused', scene: root.dataset.ambientScene,
      scrolling, disabled: root.dataset.ambientEnabled === 'false', saveData: environment.saveData ?? globalThis.navigator?.connection?.saveData,
    };
    root.dataset.ambientRunning = String(ambientAllowed(state));
    // The same conditions without the scroll: layers that can keep moving through a scroll (the studio loop on
    // capable devices) follow this instead. It only changes with Pause Motion, visibility or the chapter.
    const settled = String(ambientAllowed({ ...state, scrolling: false }));
    if (root.dataset.ambientSettled !== settled) root.dataset.ambientSettled = settled;
  };
  const observer = new Observer(update);
  observer.observe(root, { attributes: true, attributeFilter: ['data-motion', 'data-ambient-scene', 'data-ambient-enabled'] });
  const onScroll = () => {
    scrolling = true; clearTimeout(settleTimer); update();
    // The loop video and the light layer (whose emitter map belongs to one frame) wait until scrolling has settled;
    // every CSS motion layer keys on Pause Motion instead and keeps moving while the visitor scrolls, so this flag no
    // longer invalidates styles when it toggles.
    settleTimer = setTimeout(() => { scrolling = false; update(); }, SETTLE_MS);
  };
  doc.addEventListener('scroll', onScroll, { passive: true });
  doc.addEventListener('visibilitychange', update);
  media.addEventListener('change', update);
  update();
  return { update, dispose() {
    disposed = true;
    clearTimeout(settleTimer);
    doc.removeEventListener('scroll', onScroll);
    observer.disconnect();
    doc.removeEventListener('visibilitychange', update);
    media.removeEventListener('change', update);
    root.dataset.ambientRunning = 'false';
  } };
}
