import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BrandMark from '../ui/BrandMark';
import './Footer.css';

const PLATFORM_LINKS = [
  { label: 'Career Assessment', to: '/career-discovery' },
  { label: 'Career Results', to: '/career-recommendations' },
  { label: 'Features & Engine', to: '/features' },
  { label: 'Explore Disciplines', to: '/#career-library' },
];

const RESOURCE_LINKS = [
  { label: 'About AVENZA', to: '/about' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact & Advising', to: '/contact' },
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
              <span>Client-side engine · 14 curated roadmaps</span>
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
            © 2026 AVENZA Career Discovery Platform. Local browser demo workspace.
          </p>
          <p className="footer-note">
            Salary ranges &amp; growth metrics are sample catalog benchmarks for academic guidance.
          </p>
        </div>
      </div>
    </footer>
  );
}
