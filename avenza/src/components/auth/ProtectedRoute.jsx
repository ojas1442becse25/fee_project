import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectSignedOutAtLocation, selectUser } from '../../store/appSlice';

// ProtectedRoute
// --------------
// Guards routes that require a logged-in user (the /dashboard section).
// If the user is not logged in it redirects to /login and remembers the
// page they wanted so login can send them back.
const ProtectedRoute = () => {
  const user = useSelector(selectUser);
  const signedOutAt = useSelector(selectSignedOutAtLocation);
  const location = useLocation();

  if (!user) {
    if (signedOutAt === location.key) return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
