import { calculateMatches } from '../utils/careerMatcher.js';

// ------------------------------------------------------------------
// Recommendation service
//
// Thin API-facing wrapper around the deterministic scoring engine. Pages and
// hooks depend on this service rather than importing the engine directly, so
// a future REST endpoint can replace the local calculation transparently.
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
