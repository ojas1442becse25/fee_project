import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, User, Bookmark, LogOut } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSavedCareers from '../../hooks/useSavedCareers';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import BrandMark from '../../components/ui/BrandMark';
import './Dashboard.css';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { savedCount } = useSavedCareers();
  useDocumentTitle('Dashboard | Avenza');

  const navItems = [
    { to: '/dashboard', end: true, label: 'Overview', icon: LayoutDashboard },
    { to: '/dashboard/profile', label: 'My Profile', icon: User },
    { to: '/dashboard/saved-careers', label: 'Saved Careers', icon: Bookmark, badge: savedCount },
  ];

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="dashboard-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container dashboard-container">
        <aside className="dashboard-sidebar surface-card">
          <div className="sidebar-brand">
            <span className="sidebar-logo-wrap">
              <BrandMark size={19} />
            </span>
            <div>
              <span className="sidebar-title">Workspace</span>
              <span className="sidebar-subtitle">AVENZA Portal</span>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Dashboard navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? 'sidebar-link sidebar-link-active' : 'sidebar-link'
                }
              >
                <item.icon size={18} />
                <span>{item.label}</span>
                {item.badge > 0 && <span className="sidebar-badge">{item.badge}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-user">
              <div className="sidebar-avatar" aria-hidden="true">
                {initials}
              </div>
              <div className="sidebar-user-meta">
                <span className="sidebar-user-name">{user?.name || 'User'}</span>
                <span className="sidebar-user-email">Local demo account</span>
              </div>
            </div>
            <button type="button" className="sidebar-logout" onClick={logout}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <div className="dashboard-content">
          <Outlet key={user?.id} />
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
