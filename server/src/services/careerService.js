import * as careers from '../repositories/careerRepo.js';
import * as saved from '../repositories/savedCareerRepo.js';
import { query } from '../config/db.js';
import { scoreCareers } from './scoring.js';
import { profileForScoring } from './profileService.js';

const splitList = (value) => (typeof value === 'string' && value ? value.split(', ').filter(Boolean) : []);

export function mapCareerCard(row) {
  return {
    id: row.slug,
    careerId: row.career_id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    description: row.description,
    eligibility: row.eligibility,
    qualifications: row.qualifications,
    minimumMarks: Number(row.minimum_marks),
    salaryMin: Number(row.salary_min),
    salaryMax: Number(row.salary_max),
    salary: `₹${Number(row.salary_min)}L – ₹${Number(row.salary_max)}L`,
    growth: row.growth,
    difficulty: row.difficulty,
    durationYears: row.duration_years !== undefined ? Number(row.duration_years) : null,
    streams: splitList(row.streams),
    requiredSkills: splitList(row.core_skills),
    tools: splitList(row.tools),
    exams: splitList(row.exams),
    courses: splitList(row.courses),
    relatedCareers: splitList(row.related_careers),
    stepCount: Number(row.step_count ?? 0),
    isDemo: Boolean(row.is_demo),
  };
}

export async function list(params) {
  const { rows, total } = await careers.listCareers(params);
  return {
    items: rows.map(mapCareerCard),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function detail(slug, userId = 0) {
  const career = await careers.findBySlug(slug);
  if (!career) return null;
  if (!userId) {
    career.saved = false;
    return career;
  }

  const [savedRows, profile] = await Promise.all([
    saved.list(userId),
    profileForScoring(userId),
  ]);
  career.saved = savedRows.some((row) => row.slug === slug);

  // Attach the live compatibility breakdown so the details page does not
  // need a second round-trip or a stale client-side calculation.
  if (profile) {
    const dataset = await careers.allScoringCareers();
    const match = scoreCareers(profile, dataset).find((item) => item.slug === slug);
    if (match) {
      career.matchScore = match.matchScore;
      career.scoreBand = match.scoreBand;
      career.matchDetails = match.matchDetails;
      career.matchReasons = match.matchReasons;
      career.personalReason = match.personalReason;
    }
  }
  return career;
}

export async function compare(slugs, profile = null) {
  const map = await careers.detailsForSlugs(slugs);
  const items = slugs.map((slug) => map.get(slug)).filter(Boolean);
  if (!profile) return { items: items.map((item) => ({ ...item, matchScore: null, scoreBand: null })) };

  const dataset = await careers.allScoringCareers();
  const scored = scoreCareers(profile, dataset);
  const scoreBySlug = new Map(scored.map((career) => [career.slug, career]));
  return {
    items: items.map((item) => {
      const score = scoreBySlug.get(item.slug);
      return {
        ...item,
        matchScore: score?.matchScore ?? null,
        scoreBand: score?.scoreBand ?? null,
        matchDetails: score?.matchDetails ?? null,
      };
    }),
  };
}

export async function backup(slug, profile = null, limit = 6) {
  const rows = await queryCareerId(slug);
  if (!rows) return null;
  const similar = await careers.similarCareers(rows.career_id, limit);
  let scored = [];
  if (profile) {
    const dataset = await careers.allScoringCareers();
    scored = scoreCareers(profile, dataset);
  }
  const scoreBySlug = new Map(scored.map((career) => [career.slug, career]));
  return {
    career: { slug: rows.slug, title: rows.title },
    items: similar.map((row) => ({
      id: row.slug,
      slug: row.slug,
      title: row.title,
      category: row.category,
      salary: `₹${Number(row.salary_min)}L – ₹${Number(row.salary_max)}L`,
      salaryMin: Number(row.salary_min),
      salaryMax: Number(row.salary_max),
      growth: row.growth,
      difficulty: row.difficulty,
      minimumMarks: Number(row.minimum_marks),
      sharedSkillCount: Number(row.shared_count),
      sharedSkills: splitList(row.shared_skills),
      matchScore: scoreBySlug.get(row.slug)?.matchScore ?? null,
      scoreBand: scoreBySlug.get(row.slug)?.scoreBand ?? null,
    })),
  };
}

async function queryCareerId(slug) {
  const map = await careers.detailsForSlugs([slug]);
  const detail = map.get(slug);
  if (!detail) return null;
  return { career_id: detail.careerId, slug: detail.slug, title: detail.title };
}

export async function switching({ currentSlug, currentSkills = [], targetSlug }, profile = null) {
  const hasSkillsMode = !currentSlug && Array.isArray(currentSkills) && currentSkills.length > 0;
  const transition = hasSkillsMode
    ? await careers.skillSetTransition(currentSkills, targetSlug)
    : await careers.skillTransition(currentSlug, targetSlug);
  if (!transition) return null;

  const target = await careers.findBySlug(targetSlug);
  const currentMap = currentSlug ? await careers.detailsForSlugs([currentSlug]) : new Map();
  const current = currentSlug ? currentMap.get(currentSlug) : null;
  let targetScore = null;
  if (profile) {
    const dataset = await careers.allScoringCareers();
    const scored = scoreCareers(profile, dataset);
    targetScore = scored.find((career) => career.slug === targetSlug)?.matchScore ?? null;
  }

  let backupItems = [];
  if (hasSkillsMode) {
    const similar = await careers.similarCareersBySkills(currentSkills, targetSlug, 4);
    backupItems = similar.map((row) => ({
      id: row.slug,
      slug: row.slug,
      title: row.title,
      category: row.category,
      salary: `₹${Number(row.salary_min)}L – ₹${Number(row.salary_max)}L`,
      sharedSkillCount: Number(row.shared_count),
      sharedSkills: splitList(row.shared_skills),
    }));
  }

  return {
    mode: hasSkillsMode ? 'skills' : 'career',
    current: hasSkillsMode
      ? {
          slug: null,
          title: `Selected Skill Set (${currentSkills.length})`,
          category: currentSkills.slice(0, 4).join(', '),
          skills: currentSkills,
        }
      : (current ? { slug: current.slug, title: current.title, category: current.category } : { slug: currentSlug }),
    target: target
      ? {
          slug: target.slug,
          title: target.title,
          category: target.category,
          salary: target.salary,
          eligibility: target.eligibility,
          qualifications: target.qualifications,
          exams: target.exams,
          courses: target.courses,
          roadmap: target.roadmap,
          matchScore: targetScore,
        }
      : { slug: targetSlug },
    transferableSkills: transition.transferable,
    missingSkills: transition.missing,
    otherSkills: transition.extra,
    backupCareers: backupItems,
  };
}

export async function featured(limit = 9) {
  const rows = await careers.listFeatured(limit);
  return rows.map((row) => ({
    id: row.slug, slug: row.slug, title: row.title, category: row.category,
  }));
}

export async function stats() {
  const [careerRows, roadmapRows, stepRows, collegeRows, examRows, scholarshipRows, categoryRows] = await Promise.all([
    careers.listCareers({ page: 1, limit: 1, offset: 0 }),
    query('SELECT COUNT(*) AS total FROM roadmaps'),
    query('SELECT COUNT(*) AS total FROM roadmap_steps'),
    query('SELECT COUNT(*) AS total FROM colleges'),
    query('SELECT COUNT(*) AS total FROM entrance_exams'),
    query('SELECT COUNT(*) AS total FROM scholarships'),
    careers.categories(),
  ]);
  return {
    careerCount: careerRows.total,
    roadmapCount: Number(roadmapRows[0]?.total ?? 0),
    roadmapStepCount: Number(stepRows[0]?.total ?? 0),
    collegeCount: Number(collegeRows[0]?.total ?? 0),
    examCount: Number(examRows[0]?.total ?? 0),
    scholarshipCount: Number(scholarshipRows[0]?.total ?? 0),
    categoryCount: categoryRows.length,
    matchingFactorCount: 5,
    assessmentStepCount: 6,
  };
}

export async function meta() {
  const [categoryRows, streamRows, skillRows, courseRows] = await Promise.all([
    careers.categories(), careers.streams(), careers.skills(), careers.courses(),
  ]);
  return {
    categories: categoryRows,
    streams: streamRows.map((row) => row.name),
    skills: skillRows,
    courses: courseRows,
  };
}
