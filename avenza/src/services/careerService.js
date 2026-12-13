import careers from '../data/careers.json' with { type: 'json' };
import { careerApi } from './api.js';

// The bundled catalogue is only used by the deterministic client-side
// preview that keeps the marketing page usable when the API is offline.
// All account and discovery data comes from MySQL through careerApi.
export function listCareers() {
  return careers;
}

export function getCareerBySlug(slug) {
  return careers.find((career) => career.slug === slug);
}

export function mapCareerCard(career) {
  if (!career) return null;
  return {
    ...career,
    id: career.id ?? career.slug,
    recommendedStreams: career.recommendedStreams ?? career.streams ?? [],
    futureOutlook: career.futureOutlook ?? career.description ?? '',
    requiredSkills: career.requiredSkills ?? career.skills ?? [],
    isSaved: Boolean(career.isSaved),
  };
}

export function mapCareerDetail(career) {
  if (!career) return null;
  const steps = career.roadmap?.steps ?? [];
  return {
    ...mapCareerCard(career),
    roadmap: career.roadmap
      ? {
          ...career.roadmap,
          steps,
          legacySteps: steps.map((step) => ({
            stage: step.title,
            duration: step.durationWeeks ? `${step.durationWeeks} weeks` : '',
            detail: step.description,
          })),
        }
      : null,
  };
}

export async function fetchCareers(params, signal) {
  const data = await careerApi.list(params, signal);
  return { ...data, items: (data.items ?? []).map(mapCareerCard) };
}

export async function fetchCareer(slug, signal) {
  return mapCareerDetail(await careerApi.detail(slug, signal));
}

export async function fetchCareerStats() {
  return careerApi.stats();
}

export async function fetchCareerMeta() {
  return careerApi.meta();
}

export async function fetchFeaturedCareers(limit = 9) {
  const data = await careerApi.featured(limit);
  return (data.items ?? []).map(mapCareerCard);
}

export async function fetchCompare(slugs, signal) {
  const data = await careerApi.compare(slugs, signal);
  return { items: (data.items ?? []).map(mapCareerCard) };
}

export async function fetchBackup(slug, limit = 6) {
  return careerApi.backup(slug, limit);
}

export async function fetchCareerSwitch(currentSlug, targetSlug) {
  return careerApi.switch({ currentSlug, targetSlug });
}
