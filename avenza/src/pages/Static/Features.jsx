import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Compass,
  GitBranch,
  LayoutDashboard,
  Sliders,
} from 'lucide-react';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getCareerBySlug } from '../../services/careerService';
import Footer from '../../components/home/Footer';
import './Features.css';

const ANCHOR_NAV = [
  { id: 'assessment', label: 'Guided Assessment' },
  { id: 'matching', label: 'Weighted Matching' },
  { id: 'roadmaps', label: 'Career Roadmaps' },
  { id: 'workspace', label: 'Personal Workspace' },
];

const SAMPLE_STEPS = [
  { num: 1, label: 'About You', state: 'done' },
  { num: 2, label: 'Academics', state: 'done' },
  { num: 3, label: 'Interests', state: 'active' },
  { num: 4, label: 'Strengths', state: 'idle' },
  { num: 5, label: 'Goals', state: 'idle' },
  { num: 6, label: 'Review', state: 'idle' },
];

export default function Features() {
  useDocumentTitle('Features | Avenza');
  const [selectedDemoInterest, setSelectedDemoInterest] = useState('Artificial Intelligence');
  const sampleCareer = getCareerBySlug('software-engineer');

  return (
    <div className="features-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container features-container">
        <motion.header
          className="features-hero"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <span className="section-kicker">Platform Capabilities</span>
          <h1 className="features-hero-title">
            Every tool you need from{' '}
            <span className="text-gradient">first question to roadmap.</span>
          </h1>
          <p className="features-hero-sub">
            Explore how AVENZA captures your strengths, scores 60 real-world careers transparently, and organizes your shortlist inside a persistent workspace.
          </p>

          <nav className="features-anchor-pills" aria-label="Feature sections">
            {ANCHOR_NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`} className="anchor-pill">
                {item.label}
              </a>
            ))}
          </nav>
        </motion.header>

        <div className="features-showcase-stack">
          {/* Feature 1: 6-Step Guided Assessment */}
          <section id="assessment" className="feature-split-card surface-card">
            <div className="feature-split-copy">
              <span className="feature-kicker">
                <Compass size={14} />
                <span>01 · Guided Discovery</span>
              </span>
              <h2>Six-Step Interactive Assessment</h2>
              <p>
                Describe your education stage, stream, academic score, genuine interests, strengths, and entrance exam plans. Draft progress saves automatically after every step—locally as a guest, and to your account once signed in—so you never lose work.
              </p>
              <ul className="feature-bullet-list">
                <li>
                  <Check size={15} />
                  <span>Interactive multi-select cards with real-time validation</span>
                </li>
                <li>
                  <Check size={15} />
                  <span>Works seamlessly without mandatory registration</span>
                </li>
              </ul>
              <Link to="/career-discovery" className="btn btn-primary">
                <span>Start Assessment</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="feature-preview-surface">
              <div className="mini-stepper-bar">
                {SAMPLE_STEPS.map((s) => (
                  <div key={s.num} className={`mini-step-pill ${s.state}`}>
                    <span>{s.state === 'done' ? '✓' : s.num}</span>
                    <small>{s.label}</small>
                  </div>
                ))}
              </div>
              <p className="mini-preview-prompt">Interactive preview — click an interest card:</p>
              <div className="mini-interest-grid">
                {['Technology', 'Artificial Intelligence', 'Design', 'Data Analysis'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`mini-interest-btn ${selectedDemoInterest === item ? 'active' : ''}`}
                    onClick={() => setSelectedDemoInterest(item)}
                    aria-pressed={selectedDemoInterest === item}
                  >
                    <span>{item}</span>
                    {selectedDemoInterest === item && <Check size={14} />}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Feature 2: Transparent Weighted Matching */}
          <section id="matching" className="feature-split-card feature-split-reverse surface-card">
            <div className="feature-split-copy">
              <span className="feature-kicker">
                <Sliders size={14} />
                <span>02 · Multi-Factor Scoring</span>
              </span>
              <h2>Auditable 100-Point Career Matching</h2>
              <p>
                Every recommendation score is derived from five explicit weights: Stream (25 pts), Interests (25 pts), Skills (25 pts), Goal &amp; Preferences (15 pts), and Marks (10 pts). Expand any match card to inspect why it scored that way and compare options side by side.
              </p>
              <ul className="feature-bullet-list">
                <li>
                  <Check size={15} />
                  <span>Alias-aware matching connects Coding ↔ Programming &amp; Research ↔ Biology</span>
                </li>
                <li>
                  <Check size={15} />
                  <span>Built-in sample profile preview if you want to explore first</span>
                </li>
              </ul>
              <Link to="/career-recommendations" className="btn btn-primary">
                <span>View Recommendations</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="feature-preview-surface">
              <div className="weight-breakdown-box">
                <div className="weight-header">
                  <strong>Scoring Formula</strong>
                  <span>Max 100 Points</span>
                </div>
                {[
                  ['Academic Stream', '25%', 100],
                  ['Interests Overlap', '25%', 100],
                  ['Required Skills', '25%', 100],
                  ['Goal & Preferences', '15%', 60],
                  ['Marks Benchmark', '10%', 40],
                ].map(([name, val, w]) => (
                  <div key={name} className="weight-bar-item">
                    <div className="weight-bar-labels">
                      <span>{name}</span>
                      <code>{val}</code>
                    </div>
                    <div className="weight-bar-track">
                      <div className="weight-bar-fill" style={{ width: `${w}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Feature 3: Career Roadmaps */}
          <section id="roadmaps" className="feature-split-card surface-card">
            <div className="feature-split-copy">
              <span className="feature-kicker">
                <GitBranch size={14} />
                <span>03 · Sequenced Pathways</span>
              </span>
              <h2>Structured 5-Step Learning Roadmaps</h2>
              <p>
                Every career profile links your school stream to concrete next steps: degree programs, core skills to build, sample salary ranges, growth outlook, and a 5-step progression from academic foundations to career entry.
              </p>
              <ul className="feature-bullet-list">
                <li>
                  <Check size={15} />
                  <span>Direct comparison across the full 60-career catalogue spanning technology, medical, creative, &amp; public service fields</span>
                </li>
                <li>
                  <Check size={15} />
                  <span>Personal match callout overlaid directly onto each career detail page</span>
                </li>
              </ul>
              <Link to={`/career/${sampleCareer.slug}`} className="btn btn-primary">
                <span>Explore {sampleCareer.title} Roadmap</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="feature-preview-surface">
              <div className="mini-roadmap-stack">
                {sampleCareer.roadmap.map((step, i) => (
                  <div key={step.stage} className="mini-roadmap-item">
                    <span className="mini-roadmap-num">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="mini-roadmap-head">
                        <strong>{step.stage}</strong>
                        <small>{step.duration}</small>
                      </div>
                      <p>{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Feature 4: Workspace & Saved Careers */}
          <section id="workspace" className="feature-split-card feature-split-reverse surface-card">
            <div className="feature-split-copy">
              <span className="feature-kicker">
                <LayoutDashboard size={14} />
                <span>04 · Personal Workspace</span>
              </span>
              <h2>Saved Shortlist &amp; Editable Profile</h2>
              <p>
                Bookmark promising careers from results or catalog pages, edit your academic marks and strengths anytime from your Profile settings, and automatically migrate guest progress when you create an account.
              </p>
              <div className="feature-dual-actions">
                <Link to="/dashboard/saved-careers" className="btn btn-primary">
                  <BookmarkCheck size={16} />
                  <span>View Saved Careers</span>
                </Link>
                <Link to="/dashboard" className="btn btn-secondary">
                  <span>Open Dashboard</span>
                </Link>
              </div>
            </div>

            <div className="feature-preview-surface">
              <div className="mini-workspace-card">
                <div className="mini-ws-row">
                  <span className="mini-ws-badge">Redux Toolkit</span>
                  <p>Real-time synchronization between Assessment, Profile, Results, and Bookmarks.</p>
                </div>
                <div className="mini-ws-row">
                  <span className="mini-ws-badge">Account Isolation</span>
                  <p>Separate student accounts keep their own profile, saved careers, and results isolated on the server.</p>
                </div>
                <div className="mini-ws-row">
                  <span className="mini-ws-badge">Live API Insight</span>
                  <p>Dashboard includes live Fetch API career inspiration with resilient offline fallback.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
