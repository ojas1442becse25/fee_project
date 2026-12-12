import { createSlice } from '@reduxjs/toolkit';
import {
  EMAIL_RE,
  createCredential,
  getEmailKey,
  verifyPassword,
} from '../services/accountService.js';
import { normalizeProfileInput, validateProfileInput } from '../services/profileService.js';
import { createSavedEntry, mergeSavedEntries } from '../services/savedCareerService.js';

const GUEST = 'guest';
const EMPTY_LIST = [];
const safeArray = (value) => (Array.isArray(value) ? value : []);

function currentWorkspace(state) {
  const owner = state.userId ?? GUEST;
  state.workspaces[owner] ??= {};
  return state.workspaces[owner];
}

function ensureDraft(state) {
  const workspace = currentWorkspace(state);
  if (!workspace.draft || typeof workspace.draft !== 'object') {
    workspace.draft = { step: 1, form: {} };
  }
  if (!workspace.draft.form || typeof workspace.draft.form !== 'object') {
    workspace.draft.form = {};
  }
  return workspace.draft;
}

// Merges a guest workspace into an account workspace. Account data always
// wins when both sides completed the assessment, while guest bookmarks and an
// unsaved draft are preserved. If only the guest completed the assessment,
// the guest's completed profile is used instead of an incomplete account one.
function mergeGuestWorkspace(base = {}, guest = {}) {
  if (!guest) return base;

  const baseCompleted = Boolean(base.completed);
  const guestCompleted = Boolean(guest.completed);
  const profile = baseCompleted || !guestCompleted
    ? (base.profile ?? guest.profile ?? null)
    : (guest.profile ?? base.profile ?? null);

  return {
    ...guest,
    ...base,
    saved: mergeSavedEntries(safeArray(base.saved), safeArray(guest.saved)),
    draft: base.draft ?? guest.draft ?? null,
    profile,
    completed: baseCompleted || guestCompleted,
    showDemo: Boolean(base.showDemo),
  };
}

function createAccountId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `acct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const appSlice = createSlice({
  name: 'app',
  initialState: { accounts: {}, userId: null, workspaces: {} },
  reducers: {
    registered(state, { payload: account }) {
      if (!account?.id) return;
      state.accounts[account.id] = account;
      state.userId = account.id;
      delete state.signedOutAtLocation;

      const guest = state.workspaces[GUEST];
      if (guest) {
        state.workspaces[account.id] = mergeGuestWorkspace(
          state.workspaces[account.id] ?? {},
          guest
        );
        delete state.workspaces[GUEST];
      }
    },
    signedIn(state, { payload: { id, credential } }) {
      const account = state.accounts[id];
      if (!account) return;
      state.userId = id;
      delete state.signedOutAtLocation;
      if (credential) account.credential = credential;

      const guest = state.workspaces[GUEST];
      if (guest) {
        state.workspaces[id] = mergeGuestWorkspace(
          state.workspaces[id] ?? {},
          guest
        );
        delete state.workspaces[GUEST];
      }
    },
    signedOut(state, { payload: locationKey }) {
      state.userId = null;
      state.signedOutAtLocation = locationKey;
    },
    storageUnavailable(state) {
      state.persistenceError = true;
    },
    profileUpdated(state, { payload: { name, emailKey, preferences } }) {
      const account = state.accounts[state.userId];
      if (!account) return;
      account.name = name;
      if (emailKey) account.emailKey = emailKey;
      const workspace = currentWorkspace(state);
      workspace.profile = { ...workspace.profile, ...preferences, name };
    },
    draftChanged(state, { payload }) {
      currentWorkspace(state).draft = payload ?? null;
    },
    draftFormPatched(state, { payload: changes }) {
      if (!changes || typeof changes !== 'object') return;
      const draft = ensureDraft(state);
      draft.form = { ...draft.form, ...changes };
    },
    draftOptionToggled(state, { payload: { field, value } }) {
      if (typeof field !== 'string' || value === undefined) return;
      const draft = ensureDraft(state);
      const selected = safeArray(draft.form[field]);
      draft.form[field] = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value];
    },
    draftStepChanged(state, { payload }) {
      const requested = Number(payload);
      ensureDraft(state).step = Number.isFinite(requested)
        ? Math.max(1, Math.floor(requested))
        : 1;
    },
    assessmentCompleted(state, { payload }) {
      const { name, preferences } = normalizeProfileInput(payload);
      const workspace = currentWorkspace(state);
      workspace.profile = { ...preferences, name };
      workspace.completed = true;
      workspace.showDemo = false;
      workspace.draft = null;
    },
    demoLoaded(state) {
      currentWorkspace(state).showDemo = true;
    },
    bookmarkToggled(state, { payload }) {
      const entry = createSavedEntry(payload);
      if (!entry) return;
      const workspace = currentWorkspace(state);
      const saved = safeArray(workspace.saved)
        .map((item) => createSavedEntry(item))
        .filter(Boolean);
      const exists = saved.some((item) => item.id === entry.id);
      workspace.saved = exists
        ? saved.filter((item) => item.id !== entry.id)
        : [...saved, entry];
    },
    bookmarksCleared(state) {
      currentWorkspace(state).saved = [];
    },
  },
});

export default appSlice.reducer;
export const {
  signedOut,
  storageUnavailable,
  draftChanged,
  draftFormPatched,
  draftOptionToggled,
  draftStepChanged,
  assessmentCompleted,
  demoLoaded,
  bookmarkToggled,
  bookmarksCleared,
} = appSlice.actions;
const { registered, signedIn, profileUpdated } = appSlice.actions;

export const selectOwner = (state) => state.app.userId ?? GUEST;
export const selectSignedOutAtLocation = (state) => state.app.signedOutAtLocation;
export const selectPersistenceError = (state) => Boolean(state.app.persistenceError);
export const selectUser = (state) => state.app.accounts[state.app.userId] ?? null;
const selectWorkspace = (state) => state.app.workspaces[selectOwner(state)];
export const selectSaved = (state) => selectWorkspace(state)?.saved ?? EMPTY_LIST;
export const selectProfile = (state) => selectWorkspace(state)?.profile ?? null;
export const selectAssessmentComplete = (state) => Boolean(selectWorkspace(state)?.completed);
export const selectDemo = (state) => Boolean(selectWorkspace(state)?.showDemo);
export const selectDraft = (state) => selectWorkspace(state)?.draft ?? null;

function findAccount(state, emailKey) {
  if (!emailKey) return null;
  return Object.values(state.app.accounts ?? {}).find(
    (account) => account && account.emailKey === emailKey
  ) ?? null;
}

export const authenticate = ({ mode, name, email, password, signal }) => async (dispatch, getState) => {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim();
  const cleanPassword = String(password ?? '');

  if (!EMAIL_RE.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  if (mode === 'register' && cleanName.length < 2) {
    throw new Error('Display name must be at least 2 characters.');
  }

  const emailKey = await getEmailKey(cleanEmail);
  signal?.throwIfAborted();

  if (mode === 'register') {
    if (findAccount(getState(), emailKey)) {
      throw new Error('An account with this email already exists. Please switch to Sign In.');
    }
    const credential = await createCredential(cleanPassword);
    signal?.throwIfAborted();
    dispatch(registered({
      id: createAccountId(),
      name: cleanName,
      emailKey,
      credential,
    }));
    return;
  }

  const account = findAccount(getState(), emailKey);
  if (!account || !await verifyPassword(cleanPassword, account.credential)) {
    throw new Error('The demo email or password is incorrect.');
  }
  signal?.throwIfAborted();

  // Upgrade legacy hashes to the current PBKDF2 credential format.
  const credential = account.credential?.legacyHash !== undefined
    ? await createCredential(cleanPassword)
    : null;
  signal?.throwIfAborted();

  if (findAccount(getState(), emailKey)?.id !== account.id) {
    throw new Error('This demo account changed. Please try again.');
  }
  dispatch(signedIn({ id: account.id, credential }));
};

export const updateProfile = (input) => async (dispatch, getState) => {
  const errors = validateProfileInput(input);
  if (Object.keys(errors).length) {
    throw new Error(Object.values(errors)[0]);
  }

  const owner = selectOwner(getState());
  const { name, email, preferences } = normalizeProfileInput(input);
  const emailKey = email ? await getEmailKey(email) : null;

  if (owner !== selectOwner(getState()) || !selectUser(getState())) {
    throw new Error('The demo session changed. Please sign in again.');
  }

  const otherAccount = emailKey && findAccount(getState(), emailKey);
  if (otherAccount && otherAccount.id !== owner) {
    throw new Error('This email is already used by another demo account.');
  }

  dispatch(profileUpdated({ name, emailKey, preferences }));
};
