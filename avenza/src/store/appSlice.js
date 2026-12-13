import { createSlice } from '@reduxjs/toolkit';
import {
  ApiError,
  aiApi,
  assessmentApi,
  authApi,
  careerApi,
  profileApi,
  recommendationApi,
  savedApi,
} from '../services/api.js';
import { EMAIL_RE } from '../services/accountService.js';
import { normalizeProfileInput, validateProfileInput } from '../services/profileService.js';

const EMPTY_LIST = [];
const safeArray = (value) => (Array.isArray(value) ? value : []);

export const SAMPLE_PROFILE = {
  name: 'Aarav',
  education: '12th',
  class: '12th',
  stream: 'PCM',
  marks: 88,
  interests: ['Technology', 'Artificial Intelligence', 'Data Analysis', 'Mathematics'],
  skills: ['Programming', 'Problem Solving', 'Analytical Thinking', 'Mathematics'],
  priorities: ['High Salary', 'Innovation', 'Growth Opportunities'],
  workPreferences: [
    'Building Things', 'Solving Complex Problems', 'Working With Technology', 'Working With Data',
  ],
  careerGoal: 'Technology',
  entranceExam: 'JEE',
};

const initialState = {
  sessionStatus: 'loading',
  sessionError: null,
  user: null,
  profile: null,
  saved: [],
  savedStatus: 'idle',
  history: [],
  historyStatus: 'idle',
  latestResults: null,
  guest: { draft: null, showDemo: false },
  aiStatus: null,
  persistenceError: false,
  profileSaving: false,
};

function ensureDraft(state) {
  if (!state.guest.draft || typeof state.guest.draft !== 'object') {
    state.guest.draft = { step: 1, form: {} };
  }
  if (!state.guest.draft.form || typeof state.guest.draft.form !== 'object') {
    state.guest.draft.form = {};
  }
  return state.guest.draft;
}

function clearSession(state) {
  state.sessionStatus = 'guest';
  state.sessionError = null;
  state.user = null;
  state.profile = null;
  state.saved = [];
  state.savedStatus = 'idle';
  state.history = [];
  state.historyStatus = 'idle';
  state.latestResults = null;
}

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    sessionLoading(state) {
      state.sessionStatus = 'loading';
    },
    sessionLoaded(state, { payload }) {
      state.sessionStatus = 'authenticated';
      state.sessionError = null;
      state.user = payload.user ?? null;
      state.profile = payload.profile ?? null;
    },
    sessionFailed(state, { payload }) {
      state.sessionStatus = 'guest';
      state.sessionError = payload ?? null;
      state.user = null;
      state.profile = null;
    },
    signedOut(state) {
      clearSession(state);
    },
    storageUnavailable(state) {
      state.persistenceError = true;
    },
    profileSaving(state, { payload }) {
      state.profileSaving = Boolean(payload);
    },
    profileSaved(state, { payload }) {
      state.profile = payload.profile ?? state.profile;
      if (payload.user) state.user = payload.user;
      state.profileSaving = false;
    },
    savedLoaded(state, { payload }) {
      state.saved = safeArray(payload);
      state.savedStatus = 'ready';
    },
    savedAdded(state, { payload }) {
      if (!payload?.id) return;
      const exists = state.saved.some((item) => item.id === payload.id);
      state.saved = exists
        ? state.saved.map((item) => (item.id === payload.id ? payload : item))
        : [payload, ...state.saved];
      state.savedStatus = 'ready';
    },
    savedRemoved(state, { payload }) {
      state.saved = state.saved.filter((item) => item.id !== payload);
      state.savedStatus = 'ready';
    },
    savedCleared(state) {
      state.saved = [];
      state.savedStatus = 'ready';
    },
    historyLoaded(state, { payload }) {
      state.history = safeArray(payload);
      state.historyStatus = 'ready';
    },
    assessmentStored(state, { payload }) {
      const summary = payload?.summary;
      if (summary) {
        state.history = [summary, ...state.history.filter(
          (item) => item.assessmentId !== summary.assessmentId
        )];
      }
      state.historyStatus = 'ready';
    },
    resultsLoaded(state, { payload }) {
      state.latestResults = payload ?? null;
    },
    resultsCleared(state) {
      state.latestResults = null;
    },
    demoLoaded(state) {
      state.guest.showDemo = true;
    },
    draftChanged(state, { payload }) {
      state.guest.draft = payload ?? null;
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
    aiStatusLoaded(state, { payload }) {
      state.aiStatus = payload ?? null;
    },
  },
});

export default appSlice.reducer;

export const {
  sessionLoading,
  sessionLoaded,
  sessionFailed,
  signedOut,
  storageUnavailable,
  profileSaving,
  profileSaved,
  savedLoaded,
  savedAdded,
  savedRemoved,
  savedCleared,
  historyLoaded,
  assessmentStored,
  resultsLoaded,
  resultsCleared,
  demoLoaded,
  draftChanged,
  draftFormPatched,
  draftOptionToggled,
  draftStepChanged,
  aiStatusLoaded,
} = appSlice.actions;

// ---------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------
export const selectUser = (state) => state.app.user;
export const selectProfile = (state) => state.app.profile;
export const selectSessionStatus = (state) => state.app.sessionStatus;
export const selectSessionError = (state) => state.app.sessionError;
export const selectIsAuthenticated = (state) => state.app.sessionStatus === 'authenticated';
export const selectIsAdmin = (state) => state.app.user?.role === 'admin';
export const selectPersistenceError = (state) => Boolean(state.app.persistenceError);
export const selectSaved = (state) => state.app.saved ?? EMPTY_LIST;
export const selectSavedCount = (state) => selectSaved(state).length;
export const selectHistory = (state) => state.app.history ?? EMPTY_LIST;
export const selectHistoryStatus = (state) => state.app.historyStatus;
export const selectLatestResults = (state) => state.app.latestResults;
export const selectProfileSaving = (state) => state.app.profileSaving;
export const selectDemo = (state) => Boolean(state.app.guest.showDemo);
export const selectDraft = (state) => state.app.guest.draft;
export const selectAiStatus = (state) => state.app.aiStatus;
export const selectAssessmentComplete = (state) => Boolean(
  state.app.sessionStatus === 'authenticated'
  && state.app.latestResults?.scope === 'account'
  && state.app.latestResults?.results?.length
);

// ---------------------------------------------------------------------
// Thunks
// ---------------------------------------------------------------------
function summaryFromAssessment(data) {
  const results = safeArray(data?.results);
  const scores = results.map((career) => Number(career.matchScore)).filter(Number.isFinite);
  return {
    assessmentId: data.assessmentId,
    submittedAt: data.submittedAt,
    engineVersion: data.engineVersion ?? 'server-v2',
    source: 'assessment',
    recommendationCount: results.length,
    averageScore: scores.length
      ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10
      : null,
    bestScore: scores.length ? Math.max(...scores) : null,
    topCareer: results[0]?.title ?? null,
  };
}

export const loadWorkspace = () => async (dispatch) => {
  const [savedResult, historyResult, latestResult] = await Promise.allSettled([
    savedApi.list(),
    assessmentApi.list(),
    recommendationApi.latest(),
  ]);

  if (savedResult.status === 'fulfilled') {
    dispatch(savedLoaded(savedResult.value?.items ?? []));
  } else {
    dispatch(savedLoaded([]));
  }

  if (historyResult.status === 'fulfilled') {
    dispatch(historyLoaded(historyResult.value?.items ?? []));
  } else {
    dispatch(historyLoaded([]));
  }

  if (latestResult.status === 'fulfilled' && latestResult.value?.results?.length) {
    dispatch(resultsLoaded({ ...latestResult.value, scope: 'account' }));
  } else {
    dispatch(resultsCleared());
  }
};

export const loadAiStatus = () => async (dispatch) => {
  try {
    const status = await aiApi.status();
    dispatch(aiStatusLoaded(status));
    return status;
  } catch {
    return null;
  }
};

export const bootstrapSession = () => async (dispatch) => {
  dispatch(sessionLoading());
  dispatch(loadAiStatus());
  try {
    const data = await authApi.me();
    dispatch(sessionLoaded(data));
    await dispatch(loadWorkspace());
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      dispatch(sessionFailed(null));
    } else {
      dispatch(sessionFailed(error.message));
    }
    return null;
  }
};

export const authenticate = ({ mode, name, email, password }) => async (dispatch) => {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim();
  const cleanPassword = String(password ?? '');

  if (!EMAIL_RE.test(cleanEmail)) throw new Error('Please enter a valid email address.');
  if (mode === 'register') {
    if (cleanPassword.length < 8) throw new Error('Password must be at least 8 characters.');
    if (!/[A-Za-z]/.test(cleanPassword) || !/[0-9]/.test(cleanPassword)) {
      throw new Error('Password must include letters and at least one number.');
    }
    if (cleanName.length < 2) {
      throw new Error('Display name must be at least 2 characters.');
    }
  } else if (cleanPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const data = mode === 'register'
    ? await authApi.register({ name: cleanName, email: cleanEmail, password: cleanPassword })
    : await authApi.login({ email: cleanEmail, password: cleanPassword });

  dispatch(sessionLoaded(data));
  await dispatch(loadWorkspace());
  return data;
};

export const signOut = () => async (dispatch) => {
  try {
    await authApi.logout();
  } finally {
    dispatch(signedOut());
  }
};

export const updateProfile = (input) => async (dispatch) => {
  const errors = validateProfileInput(input);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);

  const { name, email, preferences } = normalizeProfileInput(input);
  dispatch(profileSaving(true));
  try {
    const data = await profileApi.update({ ...preferences, name, email });
    dispatch(profileSaved(data));
    return data;
  } catch (error) {
    dispatch(profileSaving(false));
    throw error;
  }
};

export const submitAssessment = (form) => async (dispatch, getState) => {
  const payload = {
    ...form,
    name: String(form?.name ?? getState().app.user?.name ?? '').trim(),
    marks: Number(form?.marks),
  };

  if (getState().app.sessionStatus !== 'authenticated') {
    const data = await recommendationApi.preview(payload, 12);
    dispatch(resultsLoaded({
      profile: data.profile,
      results: data.results,
      scope: 'guest',
      preview: true,
    }));
    dispatch(draftChanged(null));
    return data;
  }

  const data = await assessmentApi.create(payload);
  dispatch(profileSaved({ profile: data.profile }));
  dispatch(resultsLoaded({
    assessmentId: data.assessmentId,
    submittedAt: data.submittedAt,
    profile: data.profile,
    results: data.results,
    scope: 'account',
    historical: false,
  }));
  dispatch(assessmentStored({ summary: summaryFromAssessment(data) }));
  dispatch(draftChanged(null));
  return data;
};

export const loadSampleResults = () => async (dispatch) => {
  const data = await recommendationApi.preview({ ...SAMPLE_PROFILE }, 12);
  dispatch(demoLoaded());
  dispatch(resultsLoaded({
    profile: data.profile,
    results: data.results,
    scope: 'guest',
    preview: true,
    sample: true,
  }));
  return data;
};

export const loadFeaturedCareers = (limit = 9) => () => careerApi.featured(limit);

export const saveCareer = (career) => async (dispatch, getState) => {
  if (getState().app.sessionStatus !== 'authenticated') {
    const error = new Error('Sign in to save careers to your workspace.');
    error.code = 'AUTH_REQUIRED';
    throw error;
  }
  const slug = career?.slug ?? career?.id;
  if (!slug) throw new Error('Career could not be saved.');
  await savedApi.add(slug, career?.personalReason ?? null);
  const data = await savedApi.list();
  dispatch(savedLoaded(data?.items ?? []));
};

export const removeSavedCareer = (career) => async (dispatch, getState) => {
  if (getState().app.sessionStatus !== 'authenticated') return;
  const slug = career?.slug ?? career?.id;
  if (!slug) return;
  await savedApi.remove(slug);
  dispatch(savedRemoved(slug));
};

export const clearSavedCareers = () => async (dispatch, getState) => {
  if (getState().app.sessionStatus !== 'authenticated') return;
  await savedApi.clear();
  dispatch(savedCleared());
};
