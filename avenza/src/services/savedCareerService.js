// ------------------------------------------------------------------
// Saved-career service
//
// Normalizes bookmark payloads before they reach Redux/LocalStorage and
// merges guest bookmarks into a workspace during sign-in. Keeping this
// logic here means the bookmark payload can be swapped for a REST response
// later without changing the reducer or the UI.
// ------------------------------------------------------------------

export function createSavedEntry(career) {
  if (!career || typeof career.id !== 'string' || !career.id.trim()) return null;

  const entry = { id: career.id };

  const score = Number(career.matchScore);
  if (Number.isFinite(score)) {
    entry.matchScore = Math.max(0, Math.min(100, Math.round(score)));
  }

  if (typeof career.personalReason === 'string' && career.personalReason.trim()) {
    entry.personalReason = career.personalReason.trim();
  }

  return entry;
}

export function mergeSavedEntries(existing = [], incoming = []) {
  const merged = new Map();

  for (const entry of existing) {
    if (entry?.id) merged.set(entry.id, entry);
  }
  for (const entry of incoming) {
    if (entry?.id && !merged.has(entry.id)) merged.set(entry.id, entry);
  }

  return [...merged.values()];
}
