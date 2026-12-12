import { getEmailKey } from './accountService.js';

export const STORAGE_KEY = 'avenza_v2';
const LEGACY_KEYS = ['avenza_users', 'avenza_auth_user', 'avenza_profile', 'avenza_saved_careers', 'avenza_assessment_progress'];

function read(key) {
  try {
    return JSON.parse(globalThis.localStorage.getItem(key));
  } catch {
    return null;
  }
}

const normalizeEmail = (email) => typeof email === 'string' ? email.trim().toLowerCase() : '';
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function sanitizeWorkspace(workspace) {
  const safe = isObject(workspace) ? { ...workspace } : {};

  safe.profile = isObject(safe.profile) ? safe.profile : null;
  safe.saved = Array.isArray(safe.saved)
    ? safe.saved.filter((entry) => isObject(entry) && typeof entry.id === 'string')
    : [];
  safe.completed = Boolean(safe.completed);
  safe.showDemo = Boolean(safe.showDemo);

  if (!isObject(safe.draft)) {
    safe.draft = null;
  } else {
    safe.draft = {
      ...safe.draft,
      step: Math.max(1, Math.floor(Number(safe.draft.step) || 1)),
      form: isObject(safe.draft.form) ? safe.draft.form : {},
    };
  }

  return safe;
}

function sanitizeState(state) {
  if (!isObject(state) || !isObject(state.accounts) || !isObject(state.workspaces)) {
    return undefined;
  }

  const accounts = {};
  for (const [id, account] of Object.entries(state.accounts)) {
    if (isObject(account)) accounts[id] = account;
  }

  const workspaces = {};
  for (const [owner, workspace] of Object.entries(state.workspaces)) {
    workspaces[owner] = sanitizeWorkspace(workspace);
  }

  const userId = typeof state.userId === 'string' && accounts[state.userId]
    ? state.userId
    : null;

  return { accounts, userId, workspaces };
}

export function writeBrowserState(state) {
  globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export async function loadBrowserState() {
  const state = sanitizeState(read(STORAGE_KEY));
  if (state) return state;

  const [legacyAccounts, session, profile, saved, draft] = LEGACY_KEYS.map(read);
  if (![legacyAccounts, session, profile, saved, draft].some(Boolean)) return undefined;

  const accounts = {};
  const idsByEmail = new Map();
  if (Array.isArray(legacyAccounts)) {
    for (const account of legacyAccounts) {
      if (typeof account?.email !== 'string' || typeof account.passwordHash !== 'string') continue;
      const id = crypto.randomUUID();
      idsByEmail.set(normalizeEmail(account.email), id);
      accounts[id] = {
        id,
        name: normalizeEmail(session?.email) === normalizeEmail(account.email)
          ? session.name || account.name
          : account.name,
        emailKey: await getEmailKey(account.email),
        credential: { legacyHash: account.passwordHash },
      };
    }
  }

  const userId = idsByEmail.get(normalizeEmail(session?.email)) ?? null;
  const workspaces = {};
  const owner = idsByEmail.size === 1 ? Object.keys(accounts)[0] : 'guest';

  // The legacy app reused and relabeled shared activity when accounts switched.
  if (profile && idsByEmail.size <= 1) {
    const careerProfile = { ...profile };
    delete careerProfile.email;
    delete careerProfile.preferredCity;
    delete careerProfile.preferredState;
    const completed = Boolean(careerProfile.interests?.length && careerProfile.skills?.length && careerProfile.entranceExam);
    workspaces[owner] = { profile: careerProfile, completed };
  }

  if (idsByEmail.size <= 1) {
    const form = draft?.form && { ...draft.form };
    if (form) {
      delete form.email;
      delete form.preferredCity;
      delete form.preferredState;
    }
    workspaces[owner] = {
      ...workspaces[owner],
      saved: Array.isArray(saved) ? saved : [],
      draft: form ? { step: draft.step, form } : null,
    };
  }

  const migrated = sanitizeState({ accounts, userId, workspaces }) ?? { accounts, userId, workspaces };
  try {
    writeBrowserState(migrated);
    LEGACY_KEYS.forEach((key) => globalThis.localStorage.removeItem(key));
  } catch {
    // The running app can still use the migrated data when browser storage is unavailable.
  }
  return migrated;
}
