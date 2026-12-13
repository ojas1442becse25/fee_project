import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  selectIsAdmin,
  selectIsAuthenticated,
  selectProfile,
  selectSessionStatus,
  selectUser,
  signOut,
} from '../store/appSlice';

export default function useAuth() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const profile = useSelector(selectProfile);
  const status = useSelector(selectSessionStatus);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAdmin = useSelector(selectIsAdmin);
  const { key, pathname } = useLocation();
  const navigate = useNavigate();

  const logout = useCallback(async () => {
    await dispatch(signOut());
    if (pathname.toLowerCase().split('/')[1] !== 'dashboard') navigate('/', { replace: true });
  }, [dispatch, navigate, pathname]);

  return {
    user,
    profile,
    status,
    loading: status === 'loading',
    isAuthenticated,
    isAdmin,
    logout,
    locationKey: key,
  };
}
