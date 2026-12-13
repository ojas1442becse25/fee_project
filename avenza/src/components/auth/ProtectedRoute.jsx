import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAdmin, selectSessionStatus } from '../../store/appSlice';

// Guards authenticated areas. Admin-only routes can be wrapped with
// `adminOnly` so the server-side role check is mirrored in the UI.
const ProtectedRoute = ({ adminOnly = false }) => {
  const status = useSelector(selectSessionStatus);
  const isAdmin = useSelector(selectIsAdmin);
  const location = useLocation();

  if (status === 'loading') {
    return <p className="route-loading" role="status">Checking your session…</p>;
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
