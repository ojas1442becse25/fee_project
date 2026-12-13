// ------------------------------------------------------------------
// Guest browser storage
//
// LocalStorage is only used for unauthenticated drafts and preferences.
// Credentials, profiles, saved careers and assessments now live on the
// server. The one-time migration deliberately ignores every credential
// stored by the old browser-only demo so a client hash can never be
// treated as proof of identity.
// ------------------------------------------------------------------

export const GUEST_STORAGE_KEY = 'avenza_guest_v1';
const LEGACY_KEYS = [
  'avenza_v2',
  'avenza_users',
  'avenza_auth_user',
  'avenza_profile',
  'avenza_saved_careers',
  'avenza_assessment_progress',
];

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function readJson(key) {
  try {
    return JSON.parse(globalThis.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function sanitizeGuest(guest) {
  const safe = isObject(guest) ? guest : {};
  const draft = isObject(safe.draft)
    ? {
        step: Math.max(1, Math.floor(Number(safe.draft.step) || 1)),
        form: isObject(safe.draft.form) ? safe.draft.form : {},
      }
    : null;
  return { draft, showDemo: Boolean(safe.showDemo) };
}

export function loadGuestState() {
  const stored = readJson(GUEST_STORAGE_KEY);
  if (stored) return sanitizeGuest(stored);

  // Migrate only the guest draft and sample toggle from the previous app.
  const legacy = readJson('avenza_v2');
  const legacyGuest = isObject(legacy?.workspaces?.guest) ? legacy.workspaces.guest : null;
  const migrated = sanitizeGuest(legacyGuest);
  try {
    writeGuestState(migrated);
    LEGACY_KEYS.forEach((key) => globalThis.localStorage.removeItem(key));
  } catch {
    // The running app can still work in memory when storage is blocked.
  }
  return migrated;
}

export function writeGuestState(guest) {
  globalThis.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(sanitizeGuest(guest)));
}
