// Visitor-selected Experience and rendering quality, remembered between visits (versioned and validated). Only the
// visitor's own choices are stored, never the automatic device classification; storage that is unavailable or holds
// anything unexpected simply means the defaults (Balanced, Automatic).
export const PREFERENCES_KEY = "eo-preferences";
const VERSION = 1;
export const EXPERIENCES = ["balanced", "cinematic"];
export const QUALITIES = ["auto", "low", "high"];

export function parsePreferences(raw) {
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || value.v !== VERSION) return null;
    const out = {};
    if (EXPERIENCES.includes(value.experience)) out.experience = value.experience;
    if (QUALITIES.includes(value.quality)) out.quality = value.quality;
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

export function preferenceStorage(scope = globalThis) {
  try { return scope.localStorage ?? null; } catch { return null; }
}

export function readPreferences(storage) {
  try { return storage ? parsePreferences(storage.getItem(PREFERENCES_KEY)) : null; } catch { return null; }
}

export function writePreferences(storage, change) {
  if (!storage) return false;
  try {
    const next = { ...(readPreferences(storage) ?? {}), ...change };
    const clean = { v: VERSION };
    if (EXPERIENCES.includes(next.experience)) clean.experience = next.experience;
    if (QUALITIES.includes(next.quality)) clean.quality = next.quality;
    storage.setItem(PREFERENCES_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}
