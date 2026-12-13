import { calculateMatches } from '../utils/careerMatcher.js';
import { recommendationApi } from './api.js';

// ------------------------------------------------------------------
// Recommendation service
//
// The authoritative engine now runs on Express/MySQL. The local engine is
// retained as a deterministic fallback for marketing previews and offline
// use, while account results always come from the API.
// ------------------------------------------------------------------

export function getRecommendations(profile, limit = 6) {
  if (!profile) return [];
  return calculateMatches(profile, limit);
}

export function getAllRecommendations(profile) {
  if (!profile) return [];
  return calculateMatches(profile, 0);
}

export function getCareerMatch(profile, careerId) {
  if (!profile || !careerId) return null;
  return getAllRecommendations(profile).find((career) => career.id === careerId) ?? null;
}

export async function fetchRecommendations(profile, limit = 12) {
  const data = await recommendationApi.preview(profile, limit);
  return data.results ?? [];
}

export async function fetchLatestRecommendations() {
  return recommendationApi.latest();
}
