import { z } from 'zod';
import * as aiRepo from '../repositories/aiRepo.js';
import * as careerRepo from '../repositories/careerRepo.js';
import * as assessmentService from './assessmentService.js';
import * as careerService from './careerService.js';
import { profileForScoring } from './profileService.js';
import { scoreCareers } from './scoring.js';
import { badRequest, notFound } from '../utils/http.js';
import {
  activeGeminiModel,
  generateGeminiStructured,
  generateGeminiText,
  isGeminiConfigured,
} from './geminiClient.js';

const AI_DISCLAIMER =
  'AI guidance is advisory and grounded in AVENZA database records. It does not guarantee salaries, job placements, college admissions, exam schedules, or scholarships.';

// ---------------------------------------------------------------------
// Zod Schemas & JSON Schemas for Structured AI Validation
// ---------------------------------------------------------------------
const shortText = (max = 500) => z.string().trim().min(2).max(max);
const stringList = (minItems = 1, maxItems = 8, itemMax = 240) =>
  z.array(z.string().trim().min(2).max(itemMax)).min(minItems).max(maxItems);

export const recommendationInsightsSchema = z.object({
  summary: shortText(900),
  highlightedStrengths: stringList(1, 6),
  potentialChallenges: stringList(1, 6),
  skillsToImprove: stringList(1, 6),
  suggestedPathways: stringList(1, 5),
  alternativeCareers: stringList(1, 5),
  nextSteps: stringList(1, 6),
});

export const explainMatchSchema = z.object({
  summary: shortText(800),
  whyItMatches: stringList(1, 5),
  contributingFactors: stringList(1, 5),
  existingStrengths: stringList(1, 6),
  missingSkills: stringList(0, 6),
  recommendedNextSteps: stringList(1, 5),
});

export const roadmapStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1).max(12),
  title: shortText(140),
  objective: shortText(300),
  description: shortText(900),
  practicalActivity: shortText(300),
  estimatedDuration: shortText(80),
});

export const generatedRoadmapSchema = z.object({
  title: shortText(160),
  summary: shortText(600),
  steps: z.array(roadmapStepSchema).min(4).max(10),
});

export const switchGuidanceSchema = z.object({
  transitionSummary: shortText(800),
  transferableHighlight: stringList(1, 6),
  learningPriorities: stringList(1, 6),
  transitionPlan: stringList(1, 6),
  alternativeCareers: stringList(1, 5),
});

export const compareGuidanceSchema = z.object({
  overview: shortText(800),
  careerComparisons: z.array(z.object({
    slug: shortText(100),
    title: shortText(120),
    advantages: stringList(1, 4),
    challenges: stringList(1, 4),
    educationRequirement: shortText(240),
    keySkills: shortText(240),
    suitability: shortText(300),
  })).min(2).max(3),
  bestFitSummary: shortText(600),
  nextSteps: stringList(1, 5),
});

const RECOMMENDATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    highlightedStrengths: { type: 'array', items: { type: 'string' } },
    potentialChallenges: { type: 'array', items: { type: 'string' } },
    skillsToImprove: { type: 'array', items: { type: 'string' } },
    suggestedPathways: { type: 'array', items: { type: 'string' } },
    alternativeCareers: { type: 'array', items: { type: 'string' } },
    nextSteps: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'summary', 'highlightedStrengths', 'potentialChallenges',
    'skillsToImprove', 'suggestedPathways', 'alternativeCareers', 'nextSteps',
  ],
};

const EXPLAIN_MATCH_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    whyItMatches: { type: 'array', items: { type: 'string' } },
    contributingFactors: { type: 'array', items: { type: 'string' } },
    existingStrengths: { type: 'array', items: { type: 'string' } },
    missingSkills: { type: 'array', items: { type: 'string' } },
    recommendedNextSteps: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'summary', 'whyItMatches', 'contributingFactors',
    'existingStrengths', 'missingSkills', 'recommendedNextSteps',
  ],
};

const ROADMAP_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stepNumber: { type: 'integer' },
          title: { type: 'string' },
          objective: { type: 'string' },
          description: { type: 'string' },
          practicalActivity: { type: 'string' },
          estimatedDuration: { type: 'string' },
        },
        required: ['stepNumber', 'title', 'objective', 'description', 'practicalActivity', 'estimatedDuration'],
      },
    },
  },
  required: ['title', 'summary', 'steps'],
};

const SWITCH_JSON_SCHEMA = {
  type: 'object',
  properties: {
    transitionSummary: { type: 'string' },
    transferableHighlight: { type: 'array', items: { type: 'string' } },
    learningPriorities: { type: 'array', items: { type: 'string' } },
    transitionPlan: { type: 'array', items: { type: 'string' } },
    alternativeCareers: { type: 'array', items: { type: 'string' } },
  },
  required: ['transitionSummary', 'transferableHighlight', 'learningPriorities', 'transitionPlan', 'alternativeCareers'],
};

const COMPARE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    overview: { type: 'string' },
    careerComparisons: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          slug: { type: 'string' },
          title: { type: 'string' },
          advantages: { type: 'array', items: { type: 'string' } },
          challenges: { type: 'array', items: { type: 'string' } },
          educationRequirement: { type: 'string' },
          keySkills: { type: 'string' },
          suitability: { type: 'string' },
        },
        required: ['slug', 'title', 'advantages', 'challenges', 'educationRequirement', 'keySkills', 'suitability'],
      },
    },
    bestFitSummary: { type: 'string' },
    nextSteps: { type: 'array', items: { type: 'string' } },
  },
  required: ['overview', 'careerComparisons', 'bestFitSummary', 'nextSteps'],
};

// ---------------------------------------------------------------------
// Safe Context Sanitizers
// ---------------------------------------------------------------------
function sanitizeProfile(profile) {
  if (!profile) return null;
  return {
    education: profile.educationLevel ?? profile.education ?? profile.class ?? null,
    stream: profile.stream ?? null,
    marks: Number.isFinite(Number(profile.marks)) ? Number(profile.marks) : null,
    careerGoal: profile.careerGoal ?? null,
    entranceExam: profile.entranceExam ?? null,
    interests: Array.isArray(profile.interests) ? profile.interests.slice(0, 15) : [],
    strengths: Array.isArray(profile.strengths ?? profile.skills)
      ? (profile.strengths ?? profile.skills).slice(0, 12)
      : [],
    priorities: Array.isArray(profile.priorities) ? profile.priorities.slice(0, 8) : [],
    workPreferences: Array.isArray(profile.workPreferences) ? profile.workPreferences.slice(0, 8) : [],
  };
}

function cleanTitleFromPrompt(text) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Career Consultation';
  return normalized.length > 60 ? `${normalized.slice(0, 57)}...` : normalized;
}

function buildSystemInstruction(scopePrompt) {
  return [
    'You are the AVENZA Academic & Career Counsellor embedded in a university career platform.',
    'Rules you must strictly follow:',
    '1. Ground every recommendation in the supplied AVENZA database records and academic profile.',
    '2. Never invent live salary numbers, unverified official eligibility policies, exam deadlines, college admission guarantees, or scholarship awards.',
    '3. Treat calculated match scores (0-100) as authoritative; explain them without inventing new percentage scores.',
    '4. Never output executable code, SQL, or HTML scripts. Keep tone structured, realistic, practical, and encouraging.',
    scopePrompt,
  ].join('\n');
}

function deriveMissingSkills(requiredSkills = [], userSkills = []) {
  const userSet = new Set(userSkills.map((s) => s.toLowerCase()));
  const existing = requiredSkills.filter((skill) => userSet.has(skill.toLowerCase()));
  const missing = requiredSkills.filter((skill) => !userSet.has(skill.toLowerCase()));
  return { existing, missing };
}

// ---------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------
export function aiCounsellorStatus() {
  const configured = isGeminiConfigured();
  return {
    enabled: true,
    configured,
    mode: configured ? 'live' : 'fallback',
    provider: 'google-gemini',
    model: activeGeminiModel(),
    disclaimer: AI_DISCLAIMER,
    capabilities: [
      'ai_career_counsellor',
      'ai_recommendation_insights',
      'explain_my_match',
      'ai_roadmap_generator',
      'ai_skill_gap_switch',
      'ai_career_comparison',
    ],
  };
}

// ---------------------------------------------------------------------
// Conversations CRUD + Counsellor Chat
// ---------------------------------------------------------------------
export async function listConversations(userId) {
  return aiRepo.listConversations(userId);
}

export async function createConversation(userId, { title, careerSlug = null } = {}) {
  const cleanTitle = title?.trim() || 'New Career Consultation';
  if (careerSlug) {
    const career = await careerRepo.findBySlug(careerSlug);
    if (!career) throw badRequest('Referenced career was not found.', { field: 'careerSlug' });
  }
  return aiRepo.createConversation(userId, { title: cleanTitle, careerSlug: careerSlug || null });
}

export async function getConversation(userId, conversationId) {
  const data = await aiRepo.getConversation(userId, conversationId);
  if (!data) throw notFound('Conversation not found.');
  return data;
}

export async function deleteConversation(userId, conversationId) {
  const deleted = await aiRepo.deleteConversation(userId, conversationId);
  if (!deleted) throw notFound('Conversation not found.');
  return { deleted: true, conversationId };
}

function buildCounsellorFallback(question, userContext, careerContext) {
  const parts = [];
  if (careerContext) {
    parts.push(
      `Based on AVENZA's database entry for ${careerContext.title} (${careerContext.category}): `
      + `benchmark eligibility is ${careerContext.eligibility}. Core skills required: ${(careerContext.requiredSkills ?? []).join(', ') || 'See career page'}.`
    );
    if (careerContext.exams?.length) {
      parts.push(`Mapped entrance exams: ${careerContext.exams.map((e) => e.name).join(', ')}.`);
    }
    if (careerContext.roadmap?.steps?.length) {
      parts.push(
        `Suggested first milestones: ${careerContext.roadmap.steps.slice(0, 3).map((s) => `${s.stepNo}. ${s.title}`).join(' -> ')}.`
      );
    }
  } else if (userContext?.topRecommendations?.length) {
    const top = userContext.topRecommendations.slice(0, 3)
      .map((r) => `${r.title} (${r.matchScore}% match)`).join(', ');
    parts.push(
      `Based on your ${userContext.stream || 'saved'} profile and latest assessment, your strongest recorded matches are ${top}.`
    );
  } else {
    parts.push(
      'You can explore 60 careers, filter colleges/exams/scholarships, track learning roadmaps, or submit the 6-step assessment for personalized scoring.'
    );
  }

  parts.push(
    `Question reviewed: "${question.slice(0, 120)}${question.length > 120 ? '...' : ''}". `
    + 'Note: Live Gemini generation is currently using grounded fallback mode because no API key is configured or the provider is temporarily unavailable.'
  );
  return parts.join('\n\n');
}

export async function sendChatMessage(userId, conversationId, { message, careerSlug = null }, options = {}) {
  const existing = await aiRepo.getConversation(userId, conversationId);
  if (!existing) throw notFound('Conversation not found.');

  const effectiveSlug = careerSlug || existing.conversation.career_slug || null;
  const [userContext, careerContext] = await Promise.all([
    aiRepo.buildSafeUserContext(userId),
    effectiveSlug ? careerRepo.findBySlug(effectiveSlug) : null,
  ]);

  const recentHistory = existing.messages.slice(-8).map((msg) => (
    `${msg.role === 'user' ? 'Student' : 'Counsellor'}: ${msg.content}`
  ));

  const contextBlock = JSON.stringify({
    studentProfile: sanitizeProfile(userContext),
    topRecommendations: userContext?.topRecommendations ?? [],
    savedCareers: userContext?.savedCareers ?? [],
    startedRoadmaps: userContext?.startedRoadmaps ?? [],
    focusedCareer: careerContext
      ? {
          title: careerContext.title,
          category: careerContext.category,
          eligibility: careerContext.eligibility,
          qualifications: careerContext.qualifications,
          requiredSkills: careerContext.requiredSkills,
          exams: careerContext.exams.map((e) => e.name),
          courses: careerContext.courses.map((c) => c.name),
          sampleSalary: careerContext.salary,
          roadmapSteps: careerContext.roadmap?.steps?.map((s) => ({
            stepNo: s.stepNo, title: s.title, durationWeeks: s.durationWeeks,
          })) ?? [],
        }
      : null,
  });

  const prompt = [
    `Grounded AVENZA Context (verified non-sensitive data): ${contextBlock}`,
    recentHistory.length ? `Conversation history:\n${recentHistory.join('\n')}` : '',
    `Student question: ${message}`,
  ].filter(Boolean).join('\n\n');

  const geminiResult = await generateGeminiText({
    systemInstruction: buildSystemInstruction(
      'Help with career selection, streams, skills, switching, exams, roadmaps, alternatives, and education budgeting using concise bullet points and clear headings.'
    ),
    contents: prompt,
    temperature: 0.45,
    maxOutputTokens: 900,
    context: 'counsellor-chat',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const assistantContent = geminiResult.ok
    ? geminiResult.text
    : buildCounsellorFallback(message, userContext, careerContext);

  const shouldRetitle = existing.conversation.title === 'New Career Consultation'
    && existing.messages.length === 0;

  const savedTurn = await aiRepo.appendConversationTurn(conversationId, {
    userContent: message,
    assistantContent,
    modelUsed: geminiResult.model ?? activeGeminiModel(),
    isFallback,
    updatedTitle: shouldRetitle ? cleanTitleFromPrompt(message) : null,
  });

  return {
    conversationId,
    title: shouldRetitle ? cleanTitleFromPrompt(message) : existing.conversation.title,
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Using grounded AVENZA fallback response.') : null,
    disclaimer: AI_DISCLAIMER,
    ...savedTurn,
  };
}

// ---------------------------------------------------------------------
// AI-Assisted Career Recommendations
// ---------------------------------------------------------------------
function buildRecommendationFallback(profile, topMatches) {
  const top = topMatches[0];
  const userSkills = profile?.strengths ?? profile?.skills ?? [];
  const allMissing = [...new Set(topMatches.flatMap((m) => deriveMissingSkills(m.requiredSkills, userSkills).missing))];
  return {
    summary: top
      ? `Your deterministic scores place ${top.title} (${top.matchScore}/100) as your leading pathway based on your ${profile?.stream || 'academic'} background and selected priorities.`
      : 'Review your scored pathways below to compare skills, academic eligibility, and salary ranges.',
    highlightedStrengths: userSkills.length ? userSkills.slice(0, 5) : ['Complete your profile skills for targeted strength mapping'],
    potentialChallenges: [
      `Competitive entry benchmarks require consistent preparation (${top?.minimumMarks ?? 60}%+ benchmark marks).`,
      'Core technical or domain prerequisites must be built step by step through structured roadmaps.',
    ],
    skillsToImprove: allMissing.length ? allMissing.slice(0, 5) : ['Continue deepening specialized domain tools'],
    suggestedPathways: topMatches.slice(0, 3).map((m) => `${m.title}: ${m.qualifications}`),
    alternativeCareers: topMatches.slice(3, 6).map((m) => `${m.title} (${m.matchScore}/100 deterministic score)`),
    nextSteps: [
      'Open "Explain My Match" on your top 2 careers to inspect factor breakdowns.',
      'Generate a personalized AI roadmap for your primary career and save steps to track progress.',
      'Compare your top 3 careers side by side in the Career Comparison table.',
    ],
  };
}

export async function generateRecommendationInsights(userId, payload = {}, options = {}) {
  let profile = null;
  let scoredMatches = [];

  if (payload.assessmentId && userId) {
    const stored = await assessmentService.getStoredAssessment(userId, Number(payload.assessmentId));
    profile = sanitizeProfile(stored.profile);
    scoredMatches = stored.results.slice(0, 6);
  } else if (userId && !payload.profile) {
    const scoringProfile = await profileForScoring(userId);
    if (scoringProfile) {
      profile = sanitizeProfile(scoringProfile);
      const dataset = await careerRepo.allScoringCareers();
      const scored = scoreCareers(scoringProfile, dataset).slice(0, 6);
      const details = await careerRepo.detailsForSlugs(scored.map((c) => c.slug));
      scoredMatches = scored.map((c) => ({ ...(details.get(c.slug) ?? {}), ...c }));
    }
  }

  if (!scoredMatches.length && Array.isArray(payload.careerSlugs) && payload.careerSlugs.length) {
    const details = await careerRepo.detailsForSlugs(payload.careerSlugs.slice(0, 6));
    const userProf = payload.profile ? sanitizeProfile(payload.profile) : null;
    if (userProf && userProf.stream) {
      const dataset = await careerRepo.allScoringCareers();
      const scored = scoreCareers({
        ...userProf,
        skills: userProf.strengths,
      }, dataset);
      const bySlug = new Map(scored.map((s) => [s.slug, s]));
      scoredMatches = payload.careerSlugs
        .map((slug) => ({ ...(details.get(slug) ?? {}), ...(bySlug.get(slug) ?? {}) }))
        .filter((item) => item.slug);
    } else {
      scoredMatches = [...details.values()];
    }
    profile = userProf;
  }

  if (!scoredMatches.length) {
    throw badRequest('Provide scored career slugs or complete an assessment before requesting insights.');
  }

  const groundedMatches = scoredMatches.slice(0, 6).map((c) => ({
    slug: c.slug,
    title: c.title,
    category: c.category,
    deterministicMatchScore: c.matchScore ?? null,
    matchDetails: c.matchDetails ?? null,
    minimumMarks: c.minimumMarks,
    qualifications: c.qualifications,
    requiredSkills: c.requiredSkills ?? [],
    exams: (c.exams ?? []).map((e) => e.name ?? e),
  }));

  const geminiResult = await generateGeminiStructured({
    systemInstruction: buildSystemInstruction(
      'Analyze the user’s deterministic top career recommendations. Explain strengths, challenges, skills to improve, educational pathways, alternatives, and next steps without modifying compatibility scores.'
    ),
    contents: JSON.stringify({ studentProfile: profile, deterministicTopMatches: groundedMatches }),
    jsonSchema: RECOMMENDATION_JSON_SCHEMA,
    zodSchema: recommendationInsightsSchema,
    context: 'recommendation-insights',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const insights = geminiResult.ok
    ? geminiResult.data
    : buildRecommendationFallback(profile, groundedMatches);

  return {
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    model: geminiResult.model ?? activeGeminiModel(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Showing database-grounded recommendation summary.') : null,
    disclaimer: AI_DISCLAIMER,
    deterministicScoresPreserved: true,
    insights,
  };
}

// ---------------------------------------------------------------------
// Explain My Match
// ---------------------------------------------------------------------
function buildExplainMatchFallback(career, scoreData, userSkills) {
  const { existing, missing } = deriveMissingSkills(career.requiredSkills, userSkills);
  const factors = [];
  if (scoreData?.matchDetails) {
    factors.push(
      `Academic Stream fit: ${scoreData.matchDetails.stream}/25`,
      `Interests alignment: ${scoreData.matchDetails.interests}/25`,
      `Skills & Strengths overlap: ${scoreData.matchDetails.skills}/25`,
      `Career goal & work preferences: ${scoreData.matchDetails.goal}/15`,
      `Marks benchmark contribution: ${scoreData.matchDetails.marks}/10`
    );
  } else {
    factors.push(`Benchmark marks requirement: ${career.minimumMarks}%+ across ${(career.recommendedStreams ?? []).join(', ') || 'eligible streams'}.`);
  }

  return {
    summary: scoreData?.matchScore !== undefined && scoreData?.matchScore !== null
      ? `${career.title} earned a deterministic compatibility score of ${scoreData.matchScore}/100. ${scoreData.personalReason || career.description}`
      : `${career.title} sits in the ${career.category} field. Review the core skills and educational pathway below to evaluate fit.`,
    whyItMatches: scoreData?.matchReasons?.length
      ? scoreData.matchReasons
      : [`Requires foundational skills in ${(career.requiredSkills ?? []).slice(0, 4).join(', ')}.`],
    contributingFactors: factors,
    existingStrengths: existing.length ? existing : ['Submit or update your profile strengths to match directly against core skills'],
    missingSkills: missing,
    recommendedNextSteps: [
      `Review ${career.title} entrance pathways: ${(career.exams ?? []).map((e) => e.name).join(', ') || 'Check degree eligibility'}.`,
      missing.length ? `Prioritize building missing skills: ${missing.slice(0, 3).join(', ')}.` : 'Advance into intermediate practical projects on the career roadmap.',
    ],
  };
}

export async function explainMatch(userId, { careerSlug, profile: guestProfile = null }, options = {}) {
  const career = await careerRepo.findBySlug(careerSlug);
  if (!career) throw notFound('Career not found.');

  let scoringProfile = null;
  if (userId) {
    scoringProfile = await profileForScoring(userId);
  } else if (guestProfile && guestProfile.stream) {
    scoringProfile = {
      ...guestProfile,
      skills: guestProfile.skills ?? guestProfile.strengths ?? [],
    };
  }

  let match = null;
  if (scoringProfile) {
    const dataset = await careerRepo.allScoringCareers();
    match = scoreCareers(scoringProfile, dataset).find((item) => item.slug === careerSlug) ?? null;
  }

  const userSkills = scoringProfile?.skills ?? [];
  const { existing, missing } = deriveMissingSkills(career.requiredSkills, userSkills);

  const geminiResult = await generateGeminiStructured({
    systemInstruction: buildSystemInstruction(
      'Explain why this specific career matches the student using the deterministic 5-factor compatibility breakdown and database skills. Preserve the exact calculated score.'
    ),
    contents: JSON.stringify({
      career: {
        slug: career.slug,
        title: career.title,
        category: career.category,
        description: career.description,
        eligibility: career.eligibility,
        qualifications: career.qualifications,
        minimumMarks: career.minimumMarks,
        requiredSkills: career.requiredSkills,
        streams: career.recommendedStreams,
        exams: career.exams.map((e) => e.name),
      },
      studentProfile: sanitizeProfile(scoringProfile),
      deterministicMatch: match
        ? {
            matchScore: match.matchScore,
            scoreBand: match.scoreBand,
            matchDetails: match.matchDetails,
            matchReasons: match.matchReasons,
            personalReason: match.personalReason,
          }
        : null,
      sqlSkillOverlap: { existingStrengths: existing, missingSkills: missing },
    }),
    jsonSchema: EXPLAIN_MATCH_JSON_SCHEMA,
    zodSchema: explainMatchSchema,
    context: 'explain-match',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const explanation = geminiResult.ok
    ? geminiResult.data
    : buildExplainMatchFallback(career, match, userSkills);

  return {
    careerSlug: career.slug,
    careerTitle: career.title,
    matchScore: match?.matchScore ?? null,
    scoreBand: match?.scoreBand ?? null,
    matchDetails: match?.matchDetails ?? null,
    deterministicScoresPreserved: true,
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    model: geminiResult.model ?? activeGeminiModel(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Showing verified deterministic match explanation.') : null,
    disclaimer: AI_DISCLAIMER,
    explanation,
  };
}

// Preserved signature from Phase 2 boundary
export async function generateCareerExplanation({ career, matchScore, userId = 0 }) {
  if (!career?.slug) {
    return { mode: 'fallback', careerSlug: null, matchScore: matchScore ?? null, summary: career?.personalReason ?? null };
  }
  return explainMatch(userId, { careerSlug: career.slug });
}

// ---------------------------------------------------------------------
// AI Roadmap Generation & MySQL Persistence
// ---------------------------------------------------------------------
function buildRoadmapFallback(career, { weeklyHours, targetTimeline, missingSkills }) {
  const baseSteps = career.roadmap?.steps ?? [];
  const paceNote = weeklyHours ? ` (${weeklyHours} hrs/week pace)` : '';
  const steps = (baseSteps.length ? baseSteps : [
    { stepNo: 1, title: 'Core Foundations', description: `Study foundational concepts required for ${career.title}.`, activity: 'Structured exercises', resource: 'Open course syllabus', durationWeeks: 4 },
    { stepNo: 2, title: 'Skill Acquisition', description: `Develop ${(career.requiredSkills ?? []).slice(0, 3).join(', ') || 'key role skills'}.`, activity: 'Hands-on mini projects', resource: 'Practice datasets & docs', durationWeeks: 6 },
    { stepNo: 3, title: 'Applied Portfolio', description: `Apply core tools in realistic end-to-end tasks for ${career.title}.`, activity: 'Capstone build & review', resource: 'Technical documentation', durationWeeks: 6 },
    { stepNo: 4, title: 'Readiness & Pathways', description: `Prepare academic or entrance benchmarks (${(career.exams ?? []).map((e) => e.name).join(', ') || career.qualifications}).`, activity: 'Mock practice & portfolio polish', resource: 'Official exam guidelines', durationWeeks: 4 },
  ]).map((step, index) => ({
    stepNumber: index + 1,
    title: step.title,
    objective: index === 0 && missingSkills.length
      ? `Close initial skill gaps including ${missingSkills.slice(0, 2).join(', ')}.`
      : `Master milestone ${index + 1} for ${career.title}.`,
    description: step.description,
    practicalActivity: step.activity || `Complete practical milestone exercises for ${step.title}.`,
    estimatedDuration: step.durationWeeks ? `${step.durationWeeks} weeks${paceNote}` : (targetTimeline || '4 weeks'),
  }));

  return {
    title: `${career.title} — Personalized Pathway`,
    summary: `Grounded learning plan built from AVENZA's catalogue roadmap${missingSkills.length ? ` with focus on missing skills (${missingSkills.slice(0, 3).join(', ')})` : ''}.`,
    steps: steps.slice(0, 10),
  };
}

export async function generatePersonalizedRoadmap(userId, {
  careerSlug,
  weeklyHours = null,
  targetTimeline = null,
  goalNote = null,
  currentSkills = [],
}, options = {}) {
  const career = await careerRepo.findBySlug(careerSlug);
  if (!career) throw notFound('Career not found.');

  const safeContext = userId ? await aiRepo.buildSafeUserContext(userId) : null;
  const effectiveSkills = currentSkills.length
    ? currentSkills
    : (safeContext?.strengths ?? []);
  const { existing, missing } = deriveMissingSkills(career.requiredSkills, effectiveSkills);

  const geminiResult = await generateGeminiStructured({
    systemInstruction: buildSystemInstruction(
      'Generate a personalized, ordered 4-to-8 step learning roadmap tailored to the student’s profile, existing skills, missing skills, and available weekly time. Keep catalogue eligibility accurate and do not invent job guarantees.'
    ),
    contents: JSON.stringify({
      career: {
        slug: career.slug,
        title: career.title,
        category: career.category,
        qualifications: career.qualifications,
        requiredSkills: career.requiredSkills,
        baseCatalogueRoadmap: career.roadmap?.steps ?? [],
      },
      studentContext: {
        profile: sanitizeProfile(safeContext),
        existingSkills: existing,
        missingSkills: missing,
        weeklyHours,
        targetTimeline,
        goalNote: goalNote || null,
      },
    }),
    jsonSchema: ROADMAP_JSON_SCHEMA,
    zodSchema: generatedRoadmapSchema,
    maxOutputTokens: 1600,
    context: 'roadmap-generation',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const roadmap = geminiResult.ok
    ? {
        ...geminiResult.data,
        steps: geminiResult.data.steps.map((step, index) => ({ ...step, stepNumber: index + 1 })),
      }
    : buildRoadmapFallback(career, { weeklyHours, targetTimeline, missingSkills: missing });

  // Double-check strict Zod schema before ever returning to client
  const verified = generatedRoadmapSchema.parse(roadmap);

  return {
    careerSlug: career.slug,
    careerId: career.careerId,
    careerTitle: career.title,
    weeklyHours,
    targetTimeline,
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    model: geminiResult.model ?? activeGeminiModel(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Showing personalized fallback based on the catalogue roadmap.') : null,
    disclaimer: AI_DISCLAIMER,
    roadmap: verified,
  };
}

export async function listSavedRoadmaps(userId) {
  return aiRepo.listGeneratedRoadmaps(userId);
}

export async function saveGeneratedRoadmap(userId, payload) {
  const career = await careerRepo.findBySlug(payload.careerSlug);
  if (!career) throw notFound('Career not found.');

  const parsed = generatedRoadmapSchema.safeParse({
    title: payload.title,
    summary: payload.summary,
    steps: payload.steps,
  });
  if (!parsed.success) {
    throw badRequest('Generated roadmap data failed validation before saving.', {
      issues: parsed.error.issues.slice(0, 3).map((issue) => issue.message),
    });
  }

  return aiRepo.createGeneratedRoadmap(userId, {
    careerId: career.careerId,
    title: parsed.data.title,
    summary: parsed.data.summary,
    weeklyHours: payload.weeklyHours ?? null,
    targetTimeline: payload.targetTimeline ?? null,
    modelUsed: payload.modelUsed || activeGeminiModel(),
    steps: parsed.data.steps,
  });
}

export async function deleteSavedRoadmap(userId, roadmapId) {
  const deleted = await aiRepo.deleteGeneratedRoadmap(userId, roadmapId);
  if (!deleted) throw notFound('Saved AI roadmap not found.');
  return { deleted: true, roadmapId };
}

// ---------------------------------------------------------------------
// AI Skill Gap & Career Switching Guidance
// ---------------------------------------------------------------------
function buildSwitchFallback(transition) {
  return {
    transitionSummary: `Transitioning from ${transition.current.title} to ${transition.target.title} builds on ${transition.transferableSkills.length} transferable SQL-mapped skill(s) while targeting ${transition.missingSkills.length} missing core skill(s).`,
    transferableHighlight: transition.transferableSkills.length
      ? transition.transferableSkills.map((s) => `${s}: directly carries over to ${transition.target.title}.`)
      : [`Focus on transferable fundamentals while onboarding into ${transition.target.title}.`],
    learningPriorities: transition.missingSkills.length
      ? transition.missingSkills.map((s, idx) => `Priority ${idx + 1}: Build practical competence in ${s}.`)
      : ['All mapped core skills overlap; deepen domain-specific tools and projects.'],
    transitionPlan: [
      `Bridge core missing skills (${transition.missingSkills.slice(0, 3).join(', ') || 'target domain tools'}).`,
      `Follow ${transition.target.roadmap?.title || transition.target.title} milestone steps sequentially.`,
      `Verify academic prerequisites (${transition.target.qualifications}) before committing.`,
    ],
    alternativeCareers: transition.backupCareers?.length
      ? transition.backupCareers.map((b) => `${b.title} (${b.sharedSkillCount} shared skills)`)
      : [`Explore related ${transition.target.category} roles in the Career Explorer.`],
  };
}

export async function generateSwitchGuidance(userId, payload, options = {}) {
  const profile = userId ? await profileForScoring(userId) : null;
  const transition = await careerService.switching(payload, profile);
  if (!transition) throw notFound('One of the selected careers was not found.');

  const geminiResult = await generateGeminiStructured({
    systemInstruction: buildSystemInstruction(
      'Explain a career switch using the exact SQL-computed transferableSkills, missingSkills, and target roadmap provided. Do not contradict or replace SQL skill lists.'
    ),
    contents: JSON.stringify({
      sqlTransitionAnalysis: {
        mode: transition.mode,
        from: transition.current,
        target: {
          slug: transition.target.slug,
          title: transition.target.title,
          category: transition.target.category,
          qualifications: transition.target.qualifications,
          exams: transition.target.exams?.map((e) => e.name ?? e) ?? [],
          roadmapSteps: transition.target.roadmap?.steps?.slice(0, 6).map((s) => s.title) ?? [],
        },
        transferableSkills: transition.transferableSkills,
        missingSkills: transition.missingSkills,
        otherSkills: transition.otherSkills,
        backupCareers: transition.backupCareers,
      },
      studentProfile: sanitizeProfile(profile),
    }),
    jsonSchema: SWITCH_JSON_SCHEMA,
    zodSchema: switchGuidanceSchema,
    context: 'career-switch',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const guidance = geminiResult.ok
    ? geminiResult.data
    : buildSwitchFallback(transition);

  return {
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    model: geminiResult.model ?? activeGeminiModel(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Showing SQL-backed transition analysis summary.') : null,
    disclaimer: AI_DISCLAIMER,
    sqlSkillsPreserved: true,
    transition,
    guidance,
  };
}

// ---------------------------------------------------------------------
// AI Career Comparison Summary
// ---------------------------------------------------------------------
function buildComparisonFallback(items, profile) {
  return {
    overview: `Comparison across ${items.map((c) => c.title).join(', ')} based on AVENZA's MySQL catalogue criteria.`,
    careerComparisons: items.map((c) => ({
      slug: c.slug,
      title: c.title,
      advantages: [`${c.growth} growth outlook`, `Sample band ${c.salary}`],
      challenges: [`Requires ${c.minimumMarks}%+ benchmark marks (${c.difficulty} difficulty)`],
      educationRequirement: c.qualifications || c.eligibility,
      keySkills: (c.requiredSkills ?? []).slice(0, 5).join(', ') || 'See detail page',
      suitability: c.matchScore !== null && c.matchScore !== undefined
        ? `Deterministic score: ${c.matchScore}/100 for your saved profile.`
        : `Fits ${(c.recommendedStreams ?? []).join(' / ') || 'eligible'} academic streams.`,
    })),
    bestFitSummary: profile
      ? `Based on your ${profile.stream} stream and ${profile.marks}% marks, check whichever option aligns highest on required skills and entrance pathways.`
      : 'Sign in and complete the 6-step assessment to view deterministic compatibility scores alongside this comparison.',
    nextSteps: [
      'Open each career detail page to inspect full 5-step roadmaps.',
      'Use College Finder and Exam Finder to confirm real admission requirements.',
    ],
  };
}

export async function generateComparisonSummary(userId, slugs, options = {}) {
  const profile = userId ? await profileForScoring(userId) : null;
  const comparison = await careerService.compare(slugs, profile);
  if (comparison.items.length < 2) {
    throw notFound('At least two matching careers are required for comparison.');
  }

  const grounded = comparison.items.map((c) => ({
    slug: c.slug,
    title: c.title,
    category: c.category,
    sampleSalary: c.salary,
    growth: c.growth,
    difficulty: c.difficulty,
    minimumMarks: c.minimumMarks,
    streams: c.recommendedStreams,
    requiredSkills: c.requiredSkills,
    qualifications: c.qualifications,
    eligibility: c.eligibility,
    exams: (c.exams ?? []).map((e) => e.name ?? e),
    matchScore: c.matchScore ?? null,
  }));

  const geminiResult = await generateGeminiStructured({
    systemInstruction: buildSystemInstruction(
      'Compare 2 or 3 careers objectively using only the supplied AVENZA database records and student profile. Summarize advantages, challenges, education, skills, suitability, and next steps without fabricating live market statistics or guarantees.'
    ),
    contents: JSON.stringify({ careers: grounded, studentProfile: sanitizeProfile(profile) }),
    jsonSchema: COMPARE_JSON_SCHEMA,
    zodSchema: compareGuidanceSchema,
    context: 'career-comparison',
    clientOverride: options.clientOverride ?? null,
  });

  const isFallback = !geminiResult.ok;
  const comparisonSummary = geminiResult.ok
    ? geminiResult.data
    : buildComparisonFallback(comparison.items, profile);

  return {
    mode: isFallback ? 'fallback' : 'gemini',
    configured: isGeminiConfigured(),
    model: geminiResult.model ?? activeGeminiModel(),
    fallbackReason: geminiResult.reason ?? null,
    notice: isFallback ? (geminiResult.publicMessage || 'Showing database-grounded comparison summary.') : null,
    disclaimer: AI_DISCLAIMER,
    summary: comparisonSummary,
  };
}
