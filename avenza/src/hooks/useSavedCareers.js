import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  clearSavedCareers,
  removeSavedCareer,
  saveCareer,
  selectIsAuthenticated,
  selectSaved,
} from '../store/appSlice';

/**
 * Saved careers are owned by the server. This hook keeps the existing
 * component contract (`savedCareers`, `isSaved`, `toggleSave`) while the
 * persistence layer is now MySQL through the REST API.
 */
export default function useSavedCareers() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const savedCareers = useSelector(selectSaved);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const savedIds = useMemo(
    () => new Set(savedCareers.map((career) => career.id ?? career.slug)),
    [savedCareers]
  );

  const requireAccount = useCallback(() => {
    navigate('/login', { replace: false, state: { from: location } });
  }, [location, navigate]);

  const isSaved = useCallback(
    (id) => savedIds.has(id),
    [savedIds]
  );

  const toggleSave = useCallback(async (career) => {
    if (!isAuthenticated) {
      requireAccount();
      return;
    }
    const id = career?.id ?? career?.slug;
    if (!id) return;
    if (savedIds.has(id)) {
      await dispatch(removeSavedCareer(career));
    } else {
      await dispatch(saveCareer(career));
    }
  }, [dispatch, isAuthenticated, requireAccount, savedIds]);

  const clearSaved = useCallback(async () => {
    if (!isAuthenticated) return;
    await dispatch(clearSavedCareers());
  }, [dispatch, isAuthenticated]);

  return {
    savedCareers,
    savedCount: savedCareers.length,
    savedIds,
    isSaved,
    toggleSave,
    clearSaved,
    isAuthenticated,
  };
}
