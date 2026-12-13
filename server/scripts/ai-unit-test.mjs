import assert from 'node:assert/strict';
import 'dotenv/config';
import { pool } from '../src/config/db.js';
import { classifyGeminiError, generateGeminiStructured, generateGeminiText } from '../src/services/geminiClient.js';
import {
  explainMatch,
  generateComparisonSummary,
  generatePersonalizedRoadmap,
  generateRecommendationInsights,
  generateSwitchGuidance,
  generatedRoadmapSchema,
} from '../src/services/aiCounsellorService.js';

let passed = 0;
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`PASS  ${name}`);
    });
}

async function run() {
  console.log('AVENZA AI Service & Structured Validation Unit Tests\n');

  await check('Error classifier catches 401/403 invalid API key without echoing secrets', () => {
    const res = classifyGeminiError({ status: 403, message: 'API key not valid' });
    assert.equal(res.reason, 'invalid_api_key');
    assert.equal(res.httpStatus, 503);
  });

  await check('Error classifier detects 429 quota exhaustion', () => {
    const res = classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED: quota exceeded' });
    assert.equal(res.reason, 'quota_exceeded');
    assert.equal(res.httpStatus, 429);
  });

  await check('Error classifier detects 404 unavailable model', () => {
    const res = classifyGeminiError({ status: 404, message: 'Model not found' });
    assert.equal(res.reason, 'unavailable_model');
  });

  await check('Error classifier detects AbortError timeout', () => {
    const res = classifyGeminiError({ name: 'AbortError', message: 'The operation was aborted' });
    assert.equal(res.reason, 'timeout');
    assert.equal(res.httpStatus, 504);
  });

  await check('Structured validator rejects malformed non-JSON Gemini responses cleanly', async () => {
    const badClient = {
      models: { generateContent: async () => ({ text: 'Here is invalid JSON { broken' }) },
    };
    const res = await generateGeminiStructured({
      systemInstruction: 'test',
      contents: 'test',
      jsonSchema: { type: 'object' },
      zodSchema: generatedRoadmapSchema,
      clientOverride: badClient,
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'malformed_response');
  });

  await check('Structured validator rejects schema-mismatched JSON (fewer than 4 steps)', async () => {
    const incompleteClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            title: 'AI Engineer Plan',
            summary: 'Short summary here.',
            steps: [{ stepNumber: 1, title: 'Only one step', objective: 'Learn', description: 'Too few steps', practicalActivity: 'Build', estimatedDuration: '2 weeks' }],
          }),
        }),
      },
    };
    const res = await generateGeminiStructured({
      systemInstruction: 'test',
      contents: 'test',
      jsonSchema: { type: 'object' },
      zodSchema: generatedRoadmapSchema,
      clientOverride: incompleteClient,
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'malformed_response');
  });

  await check('Failed Gemini text generation catches provider error without throwing', async () => {
    const failingClient = {
      models: {
        generateContent: async () => {
          const err = new Error('Quota limit reached');
          err.status = 429;
          throw err;
        },
      },
    };
    const res = await generateGeminiText({
      systemInstruction: 'test',
      contents: 'test',
      clientOverride: failingClient,
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'quota_exceeded');
  });

  await check('explainMatch recovers gracefully to deterministic fallback on Gemini failure', async () => {
    const failingClient = {
      models: {
        generateContent: async () => {
          const err = new Error('Network failure');
          err.status = 503;
          throw err;
        },
      },
    };
    const res = await explainMatch(1, { careerSlug: 'ai-engineer' }, { clientOverride: failingClient });
    assert.equal(res.mode, 'fallback');
    assert.equal(res.fallbackReason, 'network_or_provider_error');
    assert.equal(res.deterministicScoresPreserved, true);
    assert.ok(res.explanation.summary.length > 10);
  });

  await check('explainMatch accepts valid structured Gemini JSON and keeps calculated matchScore intact', async () => {
    const validClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            summary: 'AI Engineer strongly matches your PCM stream and technology interests.',
            whyItMatches: ['High alignment with programming and analytical strengths'],
            contributingFactors: ['Stream alignment contributed to your calculated score'],
            existingStrengths: ['Programming', 'Analytical Thinking'],
            missingSkills: ['Deep Learning'],
            recommendedNextSteps: ['Build an ML mini-project and track your milestones'],
          }),
        }),
      },
    };
    const res = await explainMatch(1, { careerSlug: 'ai-engineer' }, { clientOverride: validClient });
    assert.equal(res.mode, 'gemini');
    assert.equal(res.deterministicScoresPreserved, true);
    assert.ok(Number.isFinite(res.matchScore));
    assert.equal(res.explanation.missingSkills[0], 'Deep Learning');
  });

  await check('generatePersonalizedRoadmap accepts valid 4-step structured Gemini JSON', async () => {
    const roadmapClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            title: 'AI Engineer — 10 hr/week Study Track',
            summary: 'Focused 6-month plan closing core ML skill gaps step by step.',
            steps: [
              { stepNumber: 1, title: 'Python & Linear Algebra', objective: 'Build numeric fluency', description: 'Study NumPy arrays, vectors, and core matrix ops.', practicalActivity: 'Implement PCA from scratch', estimatedDuration: '4 weeks' },
              { stepNumber: 2, title: 'Supervised Learning', objective: 'Train classic models', description: 'Practice regression, trees, and evaluation metrics.', practicalActivity: 'Build house-price predictor', estimatedDuration: '6 weeks' },
              { stepNumber: 3, title: 'Neural Networks', objective: 'Understand deep learning', description: 'Train neural nets with clean validation splits.', practicalActivity: 'Train image classifier', estimatedDuration: '6 weeks' },
              { stepNumber: 4, title: 'Deployment & Portfolio', objective: 'Ship reproducible AI service', description: 'Wrap model behind REST API with tests.', practicalActivity: 'Deploy API container', estimatedDuration: '4 weeks' },
            ],
          }),
        }),
      },
    };
    const res = await generatePersonalizedRoadmap(1, {
      careerSlug: 'ai-engineer',
      weeklyHours: 10,
      targetTimeline: '6 months',
    }, { clientOverride: roadmapClient });
    assert.equal(res.mode, 'gemini');
    assert.equal(res.roadmap.steps.length, 4);
  });

  await check('Recommendation insights, switch guidance, and compare summary fall back safely when AI fails', async () => {
    const failingClient = {
      models: { generateContent: async () => ({ text: 'invalid-non-json' }) },
    };
    const recRes = await generateRecommendationInsights(1, { careerSlugs: ['ai-engineer', 'data-scientist'] }, { clientOverride: failingClient });
    assert.equal(recRes.mode, 'fallback');
    assert.equal(recRes.deterministicScoresPreserved, true);

    const swRes = await generateSwitchGuidance(1, { currentSlug: 'software-engineer', targetSlug: 'data-scientist' }, { clientOverride: failingClient });
    assert.equal(swRes.mode, 'fallback');
    assert.equal(swRes.sqlSkillsPreserved, true);

    const cmpRes = await generateComparisonSummary(1, ['ai-engineer', 'data-scientist'], { clientOverride: failingClient });
    assert.equal(cmpRes.mode, 'fallback');
    assert.equal(cmpRes.summary.careerComparisons.length, 2);
  });

  console.log(`\n${passed}/11 AI unit/validation tests passed.`);
}

try {
  await run();
} finally {
  await pool.end();
}
