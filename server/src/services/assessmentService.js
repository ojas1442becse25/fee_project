import { withTransaction } from '../config/db.js';
import { badRequest, notFound } from '../utils/http.js';
import { readStringArray } from '../utils/validation.js';
import * as careers from '../repositories/careerRepo.js';
import * as assessments from '../repositories/assessmentRepo.js';
import { scoreCareers } from './scoring.js';
import { getProfile, profileForScoring, saveProfile } from './profileService.js';
import { INTEREST_OPTIONS, PRIORITY_OPTIONS, STRENGTH_OPTIONS, WORK_PREFERENCE_OPTIONS } from './options.js';

const STORED_RECOMMENDATIONS = 10;

function validateAssessmentPayload(payload) {
  const interests = readStringArray(payload.interests, { field: 'Interests', allowed: INTEREST_OPTIONS, max: 15 });
  const skills = readStringArray(payload.skills, { field: 'Strengths', allowed: STRENGTH_OPTIONS, max: 9 });
  const priorities = readStringArray(payload.priorities, { field: 'Priorities', allowed: PRIORITY_OPTIONS, max: 8 });
  const workPreferences = readStringArray(payload.workPreferences, { field: 'Work preferences', allowed: WORK_PREFERENCE_OPTIONS, max: 8 });

  if (!interests.length) throw badRequest('Select at least one interest.', { field: 'interests' });
  if (!skills.length) throw badRequest('Select at least one strength.', { field: 'skills' });
  if (!priorities.length) throw badRequest('Select at least one priority.', { field: 'priorities' });
  if (!payload.careerGoal) throw badRequest('Select a career goal.', { field: 'careerGoal' });
  if (!payload.entranceExam) throw badRequest('Select an entrance exam preference.', { field: 'entranceExam' });

  return { interests, skills, priorities, workPreferences };
}

function answersPayload(profile, lists) {
  return {
    class: [profile.class],
    stream: [profile.stream],
    marks: [profile.marks],
    career_goal: [profile.careerGoal],
    entrance_exam: [profile.entranceExam],
    interest: lists.interests,
    strength: lists.skills,
    priority: lists.priorities,
    work_preference: lists.workPreferences,
  };
}

async function attachCareerDetails(results) {
  const details = await careers.detailsForSlugs(results.map((career) => career.slug));
  return results.map((career) => ({
    ...(details.get(career.slug) ?? {}),
    ...career,
    id: career.slug,
  }));
}

export async function createAssessment(userId, payload) {
  const lists = validateAssessmentPayload(payload);
  await saveProfile(userId, { ...payload, ...lists });

  const profile = await profileForScoring(userId);
  const scoredCareers = await careers.allScoringCareers();
  const results = scoreCareers(profile, scoredCareers);
  const stored = results.slice(0, STORED_RECOMMENDATIONS);

  const assessmentId = await withTransaction(async (connection) => {
    const id = await assessments.insertAssessment(connection, userId, profile);
    await assessments.insertAnswers(connection, id, answersPayload(profile, lists));
    await assessments.insertRecommendations(connection, id, stored);
    return id;
  });

  const enriched = await attachCareerDetails(results);
  return {
    assessmentId,
    submittedAt: new Date().toISOString(),
    profile,
    results: enriched,
  };
}

export async function previewResults(payload, limit = 12) {
  const lists = validateAssessmentPayload(payload);
  const profile = {
    name: String(payload.name ?? 'Guest profile').trim() || 'Guest profile',
    class: payload.class ?? payload.education ?? '12th',
    education: payload.education ?? payload.class ?? '12th',
    stream: payload.stream,
    marks: Number(payload.marks),
    careerGoal: payload.careerGoal,
    entranceExam: payload.entranceExam,
    ...lists,
  };
  const scoredCareers = await careers.allScoringCareers();
  const results = scoreCareers(profile, scoredCareers).slice(0, limit);
  return { profile, results: await attachCareerDetails(results), preview: true };
}

export async function getStoredAssessment(userId, assessmentId) {
  const assessment = await assessments.getAssessment(assessmentId);
  if (!assessment) throw notFound('Assessment not found.');
  if (assessment.user_id !== userId) throw notFound('Assessment not found.');

  const rows = await assessments.recommendationRows(assessmentId);
  const detailMap = await careers.detailsForSlugs(rows.map((row) => row.slug));
  const results = rows.map((row) => ({
    ...(detailMap.get(row.slug) ?? {}),
    matchScore: Number(row.match_score),
    matchDetails: {
      stream: row.factor_stream,
      interests: row.factor_interests,
      skills: row.factor_skills,
      goal: row.factor_goal,
      marks: row.factor_marks,
    },
    matchReasons: row.explanation ? [row.explanation] : [],
    personalReason: row.explanation ?? '',
    historical: true,
  }));

  return {
    assessmentId: assessment.assessment_id,
    submittedAt: assessment.submitted_at,
    profile: assessment.profile_snapshot,
    source: assessment.source,
    results,
    historical: true,
  };
}

export async function latestAssessment(userId) {
  const id = await assessments.latestAssessmentId(userId);
  if (!id) throw notFound('No assessment has been submitted yet.');
  return getStoredAssessment(userId, id);
}

export async function assessmentHistory(userId) {
  return assessments.history(userId);
}

export async function assessmentAnswers(userId, assessmentId) {
  const assessment = await assessments.getAssessment(assessmentId);
  if (!assessment || assessment.user_id !== userId) throw notFound('Assessment not found.');
  return assessments.answers(assessmentId);
}

export async function currentProfile(userId) {
  const data = await getProfile(userId);
  if (!data.profile) return null;
  return data.profile;
}
