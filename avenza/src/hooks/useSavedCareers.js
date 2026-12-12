import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createSelector } from '@reduxjs/toolkit';
import { listCareers } from '../services/careerService';
import { getAllRecommendations } from '../services/recommendationService';
import { bookmarkToggled, bookmarksCleared, selectProfile, selectSaved } from '../store/appSlice';

const safeArray = (value) => (Array.isArray(value) ? value : []);

// Saved entries store only normalized ids/scores. Match percentages are
// recomputed from the current profile so edits immediately refresh the
// shortlist instead of leaving stale scores behind.
const selectSavedCareers = createSelector([selectSaved, selectProfile], (entries, profile) => {
  const liveMatches = profile ? getAllRecommendations(profile) : [];
  const matchesById = new Map(liveMatches.map((career) => [career.id, career]));
  const careers = safeArray(listCareers());

  return safeArray(entries).flatMap((entry) => {
    const career = careers.find(({ id }) => id === entry?.id);
    if (!career) return [];

    const live = matchesById.get(career.id);
    if (live) {
      return [{
        ...career,
        matchScore: live.matchScore,
        matchDetails: live.matchDetails,
        matchReasons: live.matchReasons,
        personalReason: live.personalReason,
      }];
    }

    return [{ ...career, ...entry }];
  });
});

export default function useSavedCareers() {
  const dispatch = useDispatch();
  const savedCareers = useSelector(selectSavedCareers);

  const toggleSave = useCallback((career) => {
    if (!career?.id) return;
    dispatch(bookmarkToggled(career));
  }, [dispatch]);

  const clearSaved = useCallback(() => dispatch(bookmarksCleared()), [dispatch]);

  return {
    savedCareers,
    savedCount: savedCareers.length,
    isSaved: (id) => savedCareers.some((career) => career.id === id),
    toggleSave,
    clearSaved,
  };
}
