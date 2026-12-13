import { withTransaction } from '../config/db.js';
import * as users from '../repositories/userRepo.js';
import { badRequest, notFound } from '../utils/http.js';
import {
  readEmail, readEnum, readNumber, readString, readStringArray,
} from '../utils/validation.js';
import {
  CAREER_GOALS, EDUCATION_LEVELS, ENTRANCE_EXAM_OPTIONS, INTEREST_OPTIONS,
  PRIORITY_OPTIONS, STRENGTH_OPTIONS, STREAM_OPTIONS, WORK_PREFERENCE_OPTIONS,
} from './options.js';

export function mapProfile(row, lists) {
  if (!row) return null;
  const hasProfile = Boolean(row.education_level);
  return {
    user: {
      id: row.user_id,
      name: row.full_name,
      email: row.email,
      role: row.role_name,
    },
    profile: hasProfile ? {
      name: row.full_name,
      email: row.email,
      education: row.education_level,
      class: row.education_level,
      stream: row.stream,
      marks: Number(row.marks),
      careerGoal: row.career_goal ?? '',
      entranceExam: row.entrance_exam ?? '',
      interests: lists.interests,
      skills: lists.skills,
      priorities: lists.priorities,
      workPreferences: lists.workPreferences,
    } : null,
  };
}

export async function getProfile(userId) {
  const row = await users.getProfileRow(userId);
  if (!row) throw notFound('User not found.');
  const lists = await users.getProfileLists(userId);
  return mapProfile(row, lists);
}

export async function saveProfile(userId, payload) {
  const name = readString(payload.name, { field: 'Display name', min: 2, max: 60 });
  const rawEmail = String(payload.email ?? '').trim();
  const email = rawEmail ? readEmail(rawEmail) : '';
  const education = readEnum(payload.education ?? payload.class, EDUCATION_LEVELS, 'Education level');
  const stream = readEnum(payload.stream, STREAM_OPTIONS, 'Stream');
  const marks = readNumber(payload.marks, { field: 'Marks', min: 0, max: 100 });
  const careerGoal = readEnum(payload.careerGoal, CAREER_GOALS, 'Career goal', { required: false, defaultValue: '' });
  const entranceExam = readEnum(payload.entranceExam, ENTRANCE_EXAM_OPTIONS, 'Entrance exam', { required: false, defaultValue: '' });

  const interests = readStringArray(payload.interests, { field: 'Interests', allowed: INTEREST_OPTIONS, max: 15 });
  const skills = readStringArray(payload.skills, { field: 'Strengths', allowed: STRENGTH_OPTIONS, max: 9 });
  if (!interests.length) throw badRequest('Select at least one interest.', { field: 'interests' });
  if (!skills.length) throw badRequest('Select at least one strength.', { field: 'skills' });

  const current = await users.getProfileLists(userId);
  const priorities = payload.priorities === undefined
    ? current.priorities
    : readStringArray(payload.priorities, { field: 'Priorities', allowed: PRIORITY_OPTIONS, max: 8 });
  const workPreferences = payload.workPreferences === undefined
    ? current.workPreferences
    : readStringArray(payload.workPreferences, { field: 'Work preferences', allowed: WORK_PREFERENCE_OPTIONS, max: 8 });

  if (email && await users.emailExists(email, userId)) {
    throw badRequest('This email is already used by another account.', { field: 'email' });
  }

  await withTransaction(async (connection) => {
    await users.updateIdentity(userId, { name, email });
    await users.upsertProfile(connection, userId, { education, stream, marks, careerGoal, entranceExam });
    await users.replaceProfileLists(connection, userId, { interests, skills, priorities, workPreferences });
  });

  return getProfile(userId);
}

// Shape used by the recommendation engine.
export async function profileForScoring(userId) {
  const { profile } = await getProfile(userId);
  if (!profile) return null;
  return {
    name: profile.name,
    email: profile.email,
    class: profile.class,
    education: profile.education,
    stream: profile.stream,
    marks: profile.marks,
    careerGoal: profile.careerGoal,
    entranceExam: profile.entranceExam,
    interests: profile.interests,
    skills: profile.skills,
    priorities: profile.priorities,
    workPreferences: profile.workPreferences,
  };
}
