import { assessmentQuestions } from '../data/assessmentQuestions.js';
import { getMarksError } from '../utils/marks.js';

// ------------------------------------------------------------------
// Assessment service
//
// All assessment validation / normalization lives here so the wizard
// components stay focused on rendering. These functions are pure and can
// later be replaced (or paired) with calls to a REST/MySQL backend without
// touching the UI components.
// ------------------------------------------------------------------

const intro = assessmentQuestions.find((question) => question.id === 'about-you');
const academic = assessmentQuestions.find((question) => question.id === 'academic');
const interests = assessmentQuestions.find((question) => question.id === 'interests');
const strengths = assessmentQuestions.find((question) => question.id === 'strengths');
const goals = assessmentQuestions.find((question) => question.id === 'goals');

export const ASSESSMENT_TOTAL_STEPS = assessmentQuestions.length;

export const EMPTY_ASSESSMENT_FORM = {
  name: '',
  class: '',
  stream: '',
  marks: '75',
  interests: [],
  skills: [],
  workPreferences: [],
  priorities: [],
  careerGoal: '',
  entranceExam: '',
};

export function createAssessmentForm(userName = '') {
  return { ...EMPTY_ASSESSMENT_FORM, name: userName || '' };
}

function hasSelection(value, options) {
  return Array.isArray(value) && value.some((item) => options.some(({ label }) => label === item));
}

/**
 * Returns the first step whose required answers are still missing.
 * A result equal to ASSESSMENT_TOTAL_STEPS means the form is complete.
 */
export function getFirstIncompleteStep(form = {}) {
  const safe = form && typeof form === 'object' ? form : {};
  if (!String(safe.name || '').trim() || !intro.educationLevels.includes(safe.class)) return 1;
  if (!academic.streams.includes(safe.stream) || getMarksError(safe.marks)) return 2;
  if (!hasSelection(safe.interests, interests.options)) return 3;
  if (!hasSelection(safe.skills, strengths.strengths)) return 4;
  if (
    !hasSelection(safe.priorities, goals.priorities) ||
    !goals.careerGoals.includes(safe.careerGoal) ||
    !goals.exams.includes(safe.entranceExam)
  ) {
    return 5;
  }
  return ASSESSMENT_TOTAL_STEPS;
}

export function isAssessmentComplete(form = {}) {
  return getFirstIncompleteStep(form) === ASSESSMENT_TOTAL_STEPS;
}

export function clampAssessmentStep(step, firstIncompleteStep = ASSESSMENT_TOTAL_STEPS) {
  const requested = Math.max(1, Number(step) || 1);
  const limit = Math.max(1, Number(firstIncompleteStep) || ASSESSMENT_TOTAL_STEPS);
  return Math.max(1, Math.min(requested, limit));
}

/**
 * Converts wizard answers into the profile shape used by the recommendation
 * engine and the dashboard. Keep this transformation in one place so a future
 * backend receives the exact same payload shape.
 */
export function buildAssessmentProfile(form = {}) {
  const safe = form && typeof form === 'object' ? form : {};
  return {
    ...safe,
    name: String(safe.name || '').trim(),
    class: safe.class || '',
    education: safe.class || safe.education || '',
    marks: Number(safe.marks),
  };
}
