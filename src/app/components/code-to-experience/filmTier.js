// Film resolution policy (V5.1). Precedence, highest first:
//   reduced motion (the director never loads films) > data saving > explicit quality (Light / High) > experience.
// HD masters exist per film and orientation; the Library portrait film has none yet, so it keeps its standard frames
// without asking the server for a tier that does not exist.
export const HD_TIERS = { pipeline: ["desktop", "mobile"], runtime: ["desktop", "mobile"], library: ["desktop"] };

export function hdAvailable(scene, orientation) {
  return Boolean(HD_TIERS[scene]?.includes(orientation));
}

export function chooseFilmVariant({ scene, portrait, experience, quality, saveData = false, cores = 4, memory = 8, viewport, dpr = 1, pinned = null }) {
  const base = portrait ? "mobile" : "desktop";
  if (!hdAvailable(scene, base)) return base;
  const hd = `${base}-hd`;
  if (pinned === "base" || pinned === "hd") return pinned === "hd" ? hd : base;   // measurements only
  if (saveData) return base;
  if (quality === "low") return base;
  if (quality === "high") return hd;                     // explicit: the highest available, whatever the heuristics
  if (experience !== "cinematic") return base;           // Balanced + Automatic: the standard frames (measured smoother)
  // Cinematic + Automatic: HD wherever the screen shows more pixels than the standard frames carry, unless the
  // device is clearly constrained.
  if (cores < 4 || memory < 4) return base;
  const [w, h] = portrait ? [540, 960] : [1280, 720];
  const cover = Math.max(viewport.w / w, viewport.h / h) * Math.min(2, dpr || 1);
  return cover > 1.05 ? hd : base;
}
