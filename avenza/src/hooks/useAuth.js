import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { selectUser, signedOut } from '../store/appSlice';

export default function useAuth() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const { key, pathname } = useLocation();
  const navigate = useNavigate();
  const logout = useCallback(() => {
    dispatch(signedOut(key));
    if (pathname.toLowerCase().split('/')[1] !== 'dashboard') navigate('/', { replace: true });
  }, [dispatch, key, navigate, pathname]);
  return { user, logout };
}
