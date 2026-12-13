import { useState, useEffect, useCallback, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  ArrowRight,
  LayoutDashboard,
  LogOut,
  LogIn,
  Bookmark,
  ChevronDown,
  Compass,
  BarChart3,
  Layers,
  GitCompare,
  School,
  GraduationCap,
  Award,
  Bot,
  Info,
  HelpCircle,
  Mail,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useSavedCareers from '../../hooks/useSavedCareers';
import BrandMark from '../ui/BrandMark';
import './Navbar.css';

const NAV_LINKS = [
  { name: 'Home', path: '/' },
  {
    name: 'Discover',
    path: '/career-discovery',
    children: [
      {
        name: 'Career Assessment',
        desc: '6-step guided evaluation',
        path: '/career-discovery',
        icon: Compass,
      },
      {
        name: 'Career Results',
        desc: 'Weighted match breakdowns',
        path: '/career-recommendations',
        icon: BarChart3,
      },
      {
        name: 'Career Explorer',
        desc: 'Search all 60 career roadmaps',
        path: '/careers',
        icon: Layers,
      },
      {
        name: 'Compare Careers',
        desc: 'Up to three pathways side by side',
        path: '/careers/compare',
        icon: GitCompare,
      },
      {
        name: 'AI Career Counsellor',
        desc: 'Grounded guidance powered by Gemini',
        path: '/ai-counsellor',
        icon: Bot,
      },
    ],
  },
  {
    name: 'Explore',
    path: '/colleges',
    children: [
      {
        name: 'Colleges',
        desc: 'Filter by state, type and fee',
        path: '/colleges',
        icon: School,
      },
      {
        name: 'Entrance Exams',
        desc: 'Every exam linked to careers',
        path: '/exams',
        icon: GraduationCap,
      },
      {
        name: 'Scholarships',
        desc: 'Save funding opportunities',
        path: '/scholarships',
        icon: Award,
      },
    ],
  },
  { name: 'Features', path: '/features' },
  {
    name: 'About',
    path: '/about',
    children: [
      {
        name: 'About AVENZA',
        desc: 'How match scoring and roadmaps work',
        path: '/about',
        icon: Info,
      },
      {
        name: 'Help & FAQ',
        desc: 'Common student & evaluation questions',
        path: '/faq',
        icon: HelpCircle,
      },
      {
        name: 'Contact',
        desc: 'Reach platform support & advising',
        path: '/contact',
        icon: Mail,
      },
    ],
  },
];

function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [hoveredNav, setHoveredNav] = useState(null);
  const { user, logout } = useAuth();
  const { savedCount } = useSavedCareers();
  const location = useLocation();
  const mobileToggleRef = useRef(null);
  const mobilePanelRef = useRef(null);
  const prevPathRef = useRef(location.pathname + location.hash);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 18);
    const frameId = requestAnimationFrame(handleScroll);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    const currentKey = location.pathname + location.hash;
    if (prevPathRef.current !== currentKey) {
      prevPathRef.current = currentKey;
      const frameId = requestAnimationFrame(() => {
        setIsMobileMenuOpen(false);
        setActiveDropdown(null);
      });
      return () => cancelAnimationFrame(frameId);
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 921px)');
    const closeOnDesktop = (event) => {
      if (event.matches) setIsMobileMenuOpen(false);
    };
    const panel = mobilePanelRef.current;
    const frameId = requestAnimationFrame(() => panel?.querySelector('button, a')?.focus());
    const handleMenuKey = (event) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
      if (event.key === 'Tab' && panel) {
        const controls = [...panel.querySelectorAll('a[href], button')].filter(
          (item) => item.getClientRects().length
        );
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    desktop.addEventListener('change', closeOnDesktop);
    window.addEventListener('keydown', handleMenuKey);
    return () => {
      cancelAnimationFrame(frameId);
      desktop.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('keydown', handleMenuKey);
    };
  }, [isMobileMenuOpen]);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    closeMobileMenu();
  }, [logout, closeMobileMenu]);

  const handleDropdownToggle = useCallback((name) => {
    setActiveDropdown((prev) => (prev === name ? null : name));
  }, []);

  return (
    <>
      <header
        className={`navbar${isScrolled || !isHome ? ' navbar-scrolled' : ''}${isHome ? ' navbar-home' : ''}`}
      >
        <div className="navbar-inner">
          <NavLink to="/" className="navbar-logo" aria-label="AVENZA Home">
            <div className="logo-icon-wrap">
              <BrandMark size={20} />
            </div>
            <span className="logo-text">AVENZA</span>
          </NavLink>

          <nav
            className="navbar-links"
            aria-label="Main navigation"
            onMouseLeave={() => setHoveredNav(null)}
          >
            {NAV_LINKS.map((link) => {
              const isItemActive = link.children
                ? link.children.some((c) => c.path === location.pathname)
                  || (link.name === 'Discover' && location.pathname.startsWith('/career'))
                : (link.path === '/' ? location.pathname === '/' : location.pathname === link.path);
              const showPill = hoveredNav ? hoveredNav === link.name : isItemActive;

              return link.children ? (
                <div
                  key={link.path}
                  className="nav-dropdown-wrapper"
                  onMouseEnter={() => {
                    setHoveredNav(link.name);
                    setActiveDropdown(link.name);
                  }}
                  onMouseLeave={() => setActiveDropdown(null)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setActiveDropdown(null);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && activeDropdown) {
                      setActiveDropdown(null);
                      event.currentTarget.querySelector('button')?.focus();
                    }
                  }}
                >
                  <button
                    type="button"
                    className={`nav-link nav-dropdown-trigger${isItemActive ? ' nav-link-active' : ''}`}
                    aria-expanded={activeDropdown === link.name}
                    onClick={() => handleDropdownToggle(link.name)}
                  >
                    {showPill && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        className="nav-pill-bg"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="nav-link-text">{link.name}</span>
                    <ChevronDown
                      size={14}
                      className={`dropdown-chevron${activeDropdown === link.name ? ' open' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {activeDropdown === link.name && (
                      <motion.div
                        className="nav-dropdown-panel"
                        initial={{ opacity: 0, x: '-50%', y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, x: '-50%', y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: '-50%', y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      >
                        {link.children.map((child) => {
                          const ChildIcon = child.icon;
                          return (
                            <NavLink
                              key={child.path}
                              to={child.path}
                              className={({ isActive }) =>
                                `dropdown-item${
                                  isActive && !child.path.includes('#') ? ' dropdown-item-active' : ''
                                }`
                              }
                              onClick={() => setActiveDropdown(null)}
                            >
                              <span className="dropdown-item-icon">
                                <ChildIcon size={16} />
                              </span>
                              <span className="dropdown-item-copy">
                                <span className="dropdown-item-title">{child.name}</span>
                                <span className="dropdown-item-desc">{child.desc}</span>
                              </span>
                            </NavLink>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    isActive ? 'nav-link nav-link-active' : 'nav-link'
                  }
                  onMouseEnter={() => {
                    setHoveredNav(link.name);
                    setActiveDropdown(null);
                  }}
                  end={link.path === '/'}
                >
                  {showPill && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      className="nav-pill-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="nav-link-text">{link.name}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="navbar-actions">
            {user ? (
              <>
                <NavLink
                  to="/dashboard/saved-careers"
                  className={({ isActive }) =>
                    isActive ? 'btn-nav-ghost btn-nav-ghost-active' : 'btn-nav-ghost'
                  }
                  title="Saved careers"
                >
                  <Bookmark size={16} />
                  <span>Saved</span>
                  {savedCount > 0 && <span className="saved-badge">{savedCount}</span>}
                </NavLink>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    isActive && location.pathname === '/dashboard'
                      ? 'btn-nav-ghost btn-nav-ghost-active'
                      : 'btn-nav-ghost'
                  }
                >
                  <LayoutDashboard size={16} />
                  <span>Dashboard</span>
                </NavLink>
                <button type="button" className="btn-nav-cta" onClick={handleLogout}>
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="btn-nav-ghost">
                  <LogIn size={16} />
                  <span>Sign In</span>
                </NavLink>
                <NavLink to="/career-discovery" className="btn-nav-cta">
                  <span>Get Started</span>
                  <ArrowRight size={15} />
                </NavLink>
              </>
            )}
          </div>

          <button
            ref={mobileToggleRef}
            type="button"
            className="mobile-menu-button"
            onClick={toggleMobileMenu}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu-panel"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              className="mobile-menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeMobileMenu}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-menu-panel"
              ref={mobilePanelRef}
              className="mobile-menu"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <div className="mobile-menu-content">
                <div className="mobile-menu-logo">
                  <div className="logo-icon-wrap">
                    <BrandMark size={18} />
                  </div>
                  <span className="logo-text">AVENZA</span>
                  <button
                    type="button"
                    className="mobile-menu-button mobile-menu-dismiss"
                    aria-label="Close navigation menu"
                    onClick={() => {
                      closeMobileMenu();
                      mobileToggleRef.current?.focus();
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>

                <nav className="mobile-nav-links" aria-label="Mobile navigation">
                  {NAV_LINKS.map((link) =>
                    link.children ? (
                      <div key={link.path} className="mobile-dropdown-section">
                        <button
                          type="button"
                          className="mobile-nav-link mobile-nav-section-label"
                          onClick={() => handleDropdownToggle(link.name)}
                          aria-expanded={activeDropdown === link.name}
                        >
                          <span>{link.name}</span>
                          <ChevronDown
                            size={16}
                            className={`dropdown-chevron${activeDropdown === link.name ? ' open' : ''}`}
                          />
                        </button>
                        <AnimatePresence>
                          {activeDropdown === link.name && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="mobile-dropdown-children"
                            >
                              {link.children.map((child) => (
                                <NavLink
                                  key={child.path}
                                  to={child.path}
                                  className={({ isActive }) =>
                                    `mobile-nav-link mobile-child-link${
                                      isActive && !child.path.includes('#')
                                        ? ' mobile-nav-link-active'
                                        : ''
                                    }`
                                  }
                                  onClick={closeMobileMenu}
                                >
                                  {child.name}
                                </NavLink>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <NavLink
                        key={link.path}
                        to={link.path}
                        className={({ isActive }) =>
                          isActive ? 'mobile-nav-link mobile-nav-link-active' : 'mobile-nav-link'
                        }
                        end={link.path === '/'}
                        onClick={closeMobileMenu}
                      >
                        {link.name}
                      </NavLink>
                    )
                  )}
                </nav>

                <div className="mobile-actions">
                  {user ? (
                    <>
                      <NavLink
                        to="/dashboard/saved-careers"
                        className="btn btn-secondary"
                        onClick={closeMobileMenu}
                      >
                        <Bookmark size={17} />
                        <span>Saved Careers {savedCount > 0 ? `(${savedCount})` : ''}</span>
                      </NavLink>
                      <NavLink
                        to="/dashboard"
                        className="btn btn-secondary"
                        onClick={closeMobileMenu}
                      >
                        <LayoutDashboard size={17} />
                        <span>Dashboard</span>
                      </NavLink>
                      <button type="button" className="btn btn-primary" onClick={handleLogout}>
                        <LogOut size={17} />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <NavLink to="/login" className="btn btn-secondary" onClick={closeMobileMenu}>
                        <LogIn size={17} />
                        <span>Sign In</span>
                      </NavLink>
                      <NavLink
                        to="/career-discovery"
                        className="btn btn-primary"
                        onClick={closeMobileMenu}
                      >
                        <span>Get Started</span>
                        <ArrowRight size={17} />
                      </NavLink>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
