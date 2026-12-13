import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BrandMark from '../ui/BrandMark';
import './Footer.css';

const PLATFORM_LINKS = [
  { label: 'Career Assessment', to: '/career-discovery' },
  { label: 'Career Explorer', to: '/careers' },
  { label: 'Compare Careers', to: '/careers/compare' },
  { label: 'Career Results', to: '/career-recommendations' },
];

const RESOURCE_LINKS = [
  { label: 'Colleges Finder', to: '/colleges' },
  { label: 'Entrance Exams', to: '/exams' },
  { label: 'Scholarships', to: '/scholarships' },
  { label: 'About & FAQ', to: '/faq' },
];

const WORKSPACE_LINKS = [
  { label: 'Sign In / Register', to: '/login' },
  { label: 'Workspace Dashboard', to: '/dashboard' },
  { label: 'My Profile', to: '/dashboard/profile' },
  { label: 'Saved Careers', to: '/dashboard/saved-careers' },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <Link to="/" className="footer-logo" aria-label="AVENZA Home">
              <span className="footer-logo-icon-wrap">
                <BrandMark size={20} />
              </span>
              <span className="footer-logo-text">AVENZA</span>
            </Link>
            <p className="footer-tagline">
              Intelligent career discovery and pathway architecture for students and emerging professionals.
            </p>
            <div className="footer-status-pill">
              <span className="footer-status-dot" aria-hidden="true" />
              <span>MySQL-backed catalogue · 60 career roadmaps</span>
            </div>
          </div>

          <div className="footer-links-col">
            <h3 className="footer-col-title">Platform</h3>
            <ul className="footer-link-list">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="footer-link">
                    <span>{item.label}</span>
                    <ArrowUpRight size={13} className="footer-link-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links-col">
            <h3 className="footer-col-title">Resources</h3>
            <ul className="footer-link-list">
              {RESOURCE_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="footer-link">
                    <span>{item.label}</span>
                    <ArrowUpRight size={13} className="footer-link-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-links-col">
            <h3 className="footer-col-title">Workspace</h3>
            <ul className="footer-link-list">
              {WORKSPACE_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="footer-link">
                    <span>{item.label}</span>
                    <ArrowUpRight size={13} className="footer-link-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">
            © 2026 AVENZA Career Discovery Platform. All rights reserved.
          </p>
          <p className="footer-note">
            Salary ranges, fees and growth metrics are illustrative sample data for academic guidance.
          </p>
        </div>
      </div>
    </footer>
  );
}
