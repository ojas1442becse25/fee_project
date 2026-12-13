import { selectAssessmentComplete, selectLatestResults, selectProfile } from './appSlice';

// The results page can display three kinds of profile:
//   1. the signed-in account profile / latest stored assessment
//   2. a guest assessment preview held in memory
//   3. the built-in sample profile triggered from the empty state
export const selectResultsProfile = (state) => {
  const latest = selectLatestResults(state);
  if (latest?.profile) return latest.profile;
  if (selectAssessmentComplete(state)) return selectProfile(state);
  return null;
};

export const selectResultsPayload = (state) => {
  const latest = selectLatestResults(state);
  if (!latest?.results?.length) return null;
  return latest;
};
