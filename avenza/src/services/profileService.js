import { EMAIL_RE } from './accountService.js';
import { getMarksError } from '../utils/marks.js';

// ------------------------------------------------------------------
// Profile service
//
// Validation + normalization for the editable dashboard profile. The UI
// consumes validateProfileInput for field-level errors and the Redux thunk
// consumes both helpers before persisting. A future API service can reuse
// the same input contract.
// ------------------------------------------------------------------

const ARRAY_FIELDS = ['interests', 'skills', 'workPreferences', 'priorities'];

export function validateProfileInput(profile = {}) {
  const safe = profile && typeof profile === 'object' ? profile : {};
  const errors = {};

  if (!String(safe.name ?? '').trim()) {
    errors.name = 'Display name is required.';
  }

  const email = String(safe.email ?? '').trim();
  if (email && !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const marksError = getMarksError(safe.marks);
  if (marksError) errors.marks = marksError;

  return errors;
}

export function normalizeProfileInput(profile = {}) {
  const safe = profile && typeof profile === 'object' ? profile : {};
  const { name, email, ...rawPreferences } = safe;
  const preferences = { ...rawPreferences };

  for (const field of ARRAY_FIELDS) {
    if (Array.isArray(preferences[field])) {
      preferences[field] = preferences[field].filter((item) => typeof item === 'string');
    }
  }

  if (preferences.marks !== '' && preferences.marks !== undefined && preferences.marks !== null) {
    preferences.marks = Number(preferences.marks);
  }

  return {
    name: String(name ?? '').trim(),
    email: String(email ?? '').trim(),
    preferences,
  };
}
