import { query, withTransaction } from '../config/db.js';
import * as users from './userRepo.js';
import * as assessments from './assessmentRepo.js';
import * as saved from './savedCareerRepo.js';
import * as roadmaps from './roadmapRepo.js';

// ---------------------------------------------------------------------
// AI Conversations & Messages
// ---------------------------------------------------------------------
export async function listConversations(userId) {
  return query(
    `SELECT ac.id, ac.title, ac.career_slug, ac.created_at, ac.updated_at,
            COUNT(am.id) AS message_count,
            (SELECT am2.content
               FROM ai_messages am2
              WHERE am2.conversation_id = ac.id
              ORDER BY am2.created_at DESC, am2.id DESC
              LIMIT 1) AS last_message
       FROM ai_conversations ac
       LEFT JOIN ai_messages am ON am.conversation_id = ac.id
      WHERE ac.user_id = ?
      GROUP BY ac.id, ac.title, ac.career_slug, ac.created_at, ac.updated_at
      ORDER BY ac.updated_at DESC, ac.id DESC`,
    [userId]
  );
}

export async function createConversation(userId, { title = 'New Career Consultation', careerSlug = null } = {}) {
  const result = await query(
    'INSERT INTO ai_conversations (user_id, title, career_slug) VALUES (?, ?, ?)',
    [userId, title, careerSlug]
  );
  const rows = await query(
    'SELECT id, user_id, title, career_slug, created_at, updated_at FROM ai_conversations WHERE id = ?',
    [result.insertId]
  );
  return rows[0] ?? null;
}

export async function getConversation(userId, conversationId) {
  const convRows = await query(
    'SELECT id, user_id, title, career_slug, created_at, updated_at FROM ai_conversations WHERE id = ? AND user_id = ?',
    [conversationId, userId]
  );
  const conversation = convRows[0];
  if (!conversation) return null;

  const messages = await query(
    `SELECT id, conversation_id, role, content, model_used, is_fallback, created_at
       FROM ai_messages
      WHERE conversation_id = ?
      ORDER BY created_at ASC, id ASC`,
    [conversation.id]
  );

  return { conversation, messages };
}

export async function appendConversationTurn(conversationId, {
  userContent,
  assistantContent,
  modelUsed = null,
  isFallback = false,
  updatedTitle = null,
}) {
  return withTransaction(async (connection) => {
    const [userRes] = await connection.execute(
      `INSERT INTO ai_messages (conversation_id, role, content, model_used, is_fallback)
       VALUES (?, 'user', ?, NULL, FALSE)`,
      [conversationId, userContent]
    );
    const [assistantRes] = await connection.execute(
      `INSERT INTO ai_messages (conversation_id, role, content, model_used, is_fallback)
       VALUES (?, 'assistant', ?, ?, ?)`,
      [conversationId, assistantContent, modelUsed, Boolean(isFallback)]
    );
    if (updatedTitle) {
      await connection.execute(
        'UPDATE ai_conversations SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [updatedTitle, conversationId]
      );
    } else {
      await connection.execute(
        'UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [conversationId]
      );
    }
    const [rows] = await connection.execute(
      `SELECT id, conversation_id, role, content, model_used, is_fallback, created_at
         FROM ai_messages
        WHERE id IN (?, ?)
        ORDER BY id ASC`,
      [userRes.insertId, assistantRes.insertId]
    );
    return { userMessage: rows[0], assistantMessage: rows[1] };
  });
}

export async function deleteConversation(userId, conversationId) {
  const result = await query(
    'DELETE FROM ai_conversations WHERE id = ? AND user_id = ?',
    [conversationId, userId]
  );
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// AI Generated Roadmaps (Explicit User-Saved)
// ---------------------------------------------------------------------
export async function listGeneratedRoadmaps(userId) {
  const roadmapsRows = await query(
    `SELECT agr.id, agr.user_id, agr.career_id, c.slug AS career_slug, c.title AS career_title,
            cc.name AS category_name, agr.title, agr.summary, agr.weekly_hours,
            agr.target_timeline, agr.model_used, agr.created_at
       FROM ai_generated_roadmaps agr
       JOIN careers c ON c.career_id = agr.career_id
       JOIN career_categories cc ON cc.category_id = c.category_id
      WHERE agr.user_id = ?
      ORDER BY agr.created_at DESC, agr.id DESC`,
    [userId]
  );
  if (!roadmapsRows.length) return [];

  const ids = roadmapsRows.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const stepRows = await query(
    `SELECT id, roadmap_id, step_number, title, objective, description, practical_activity, estimated_duration
       FROM ai_roadmap_steps
      WHERE roadmap_id IN (${placeholders})
      ORDER BY roadmap_id ASC, step_number ASC`,
    ids
  );

  const byRoadmap = new Map();
  for (const step of stepRows) {
    if (!byRoadmap.has(step.roadmap_id)) byRoadmap.set(step.roadmap_id, []);
    byRoadmap.get(step.roadmap_id).push({
      id: step.id,
      stepNumber: step.step_number,
      title: step.title,
      objective: step.objective,
      description: step.description,
      practicalActivity: step.practical_activity,
      estimatedDuration: step.estimated_duration,
    });
  }

  return roadmapsRows.map((row) => ({
    id: row.id,
    careerId: row.career_id,
    careerSlug: row.career_slug,
    careerTitle: row.career_title,
    category: row.category_name,
    title: row.title,
    summary: row.summary,
    weeklyHours: row.weekly_hours,
    targetTimeline: row.target_timeline,
    modelUsed: row.model_used,
    createdAt: row.created_at,
    steps: byRoadmap.get(row.id) ?? [],
  }));
}

export async function createGeneratedRoadmap(userId, {
  careerId,
  title,
  summary,
  weeklyHours = null,
  targetTimeline = null,
  modelUsed = null,
  steps,
}) {
  const roadmapId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO ai_generated_roadmaps
         (user_id, career_id, title, summary, weekly_hours, target_timeline, model_used)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, careerId, title, summary ?? null, weeklyHours, targetTimeline, modelUsed]
    );
    const id = result.insertId;
    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      await connection.execute(
        `INSERT INTO ai_roadmap_steps
           (roadmap_id, step_number, title, objective, description, practical_activity, estimated_duration)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          index + 1,
          step.title,
          step.objective ?? null,
          step.description,
          step.practicalActivity ?? null,
          step.estimatedDuration,
        ]
      );
    }
    return id;
  });

  const rows = await listGeneratedRoadmaps(userId);
  return rows.find((item) => item.id === roadmapId) ?? null;
}

export async function deleteGeneratedRoadmap(userId, roadmapId) {
  const result = await query(
    'DELETE FROM ai_generated_roadmaps WHERE id = ? AND user_id = ?',
    [roadmapId, userId]
  );
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Safe User Context Builder (Excludes email, password, credentials)
// ---------------------------------------------------------------------
export async function buildSafeUserContext(userId) {
  if (!userId) return null;

  const [profileRow, lists, latestId, savedRows, roadmapRows] = await Promise.all([
    users.getProfileRow(userId),
    users.getProfileLists(userId),
    assessments.latestAssessmentId(userId),
    saved.list(userId),
    roadmaps.startedRoadmaps(userId),
  ]);

  let topRecommendations = [];
  if (latestId) {
    const recRows = await query(
      `SELECT r.rank_no, r.match_score, r.factor_stream, r.factor_interests,
              r.factor_skills, r.factor_goal, r.factor_marks,
              c.slug, c.title, cc.name AS category
         FROM recommendations r
         JOIN careers c ON c.career_id = r.career_id
         JOIN career_categories cc ON cc.category_id = c.category_id
        WHERE r.assessment_id = ?
        ORDER BY r.rank_no ASC
        LIMIT 5`,
      [latestId]
    );
    topRecommendations = recRows.map((row) => ({
      slug: row.slug,
      title: row.title,
      category: row.category,
      matchScore: Number(row.match_score),
      factors: {
        stream: row.factor_stream,
        interests: row.factor_interests,
        skills: row.factor_skills,
        goal: row.factor_goal,
        marks: row.factor_marks,
      },
    }));
  }

  // Note: email, password_hash, tokens, and internal user credentials are NEVER sent to Gemini.
  return {
    educationLevel: profileRow?.education_level ?? null,
    stream: profileRow?.stream ?? null,
    marks: profileRow?.marks !== undefined && profileRow?.marks !== null ? Number(profileRow.marks) : null,
    careerGoal: profileRow?.career_goal ?? null,
    entranceExam: profileRow?.entrance_exam ?? null,
    interests: lists.interests ?? [],
    strengths: lists.skills ?? [],
    priorities: lists.priorities ?? [],
    workPreferences: lists.workPreferences ?? [],
    savedCareers: savedRows.slice(0, 8).map((row) => ({
      slug: row.slug,
      title: row.title,
      category: row.category,
    })),
    startedRoadmaps: roadmapRows.slice(0, 6).map((row) => ({
      slug: row.career_slug,
      title: row.career_title,
      completionPct: Number(row.completion_pct),
    })),
    topRecommendations,
  };
}
