import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Layers,
  Sliders,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { fetchCareerStats, listCareers } from '../../services/careerService';
import Footer from '../../components/home/Footer';
import './About.css';

const PIPELINE_STAGES = [
  {
    stage: '01 · Intake',
    title: 'Academic & Personal Profile',
    desc: 'Capture your current education stage, stream (PCM, PCB, Commerce, Arts, or Other), marks percentage, interests, and strengths.',
    icon: Layers,
  },
  {
    stage: '02 · Vector Weighting',
    title: 'Multi-Factor Evaluation',
    desc: 'Our deterministic engine weighs Stream (25 pts), Interests (25 pts), Skills (25 pts), Goal & Preferences (15 pts), and Marks (10 pts).',
    icon: Sliders,
  },
  {
    stage: '03 · Explainability',
    title: 'Transparent Match Reasons',
    desc: 'Every ranked recommendation explicitly lists which of your selections boosted its score—zero hidden black-box rules.',
    icon: BrainCircuit,
  },
  {
    stage: '04 · Trajectory',
    title: 'Actionable Career Roadmaps',
    desc: 'Explore 5-step milestone timelines, required tools and skills, illustrative salary bands, and bookmark favorites to your account.',
    icon: TrendingUp,
  },
];

const COMPARISON_ROWS = [
  {
    criterion: 'Guidance Basis',
    traditional: 'Generic personality labels or informal peer advice.',
    avenza: 'Weighted alignment across academic stream, skills, interests, goals, and marks.',
  },
  {
    criterion: 'Score Transparency',
    traditional: 'Opaque recommendations with no breakdown of why they fit.',
    avenza: 'Full 100-point scoring breakdown and tailored match reasons per career.',
  },
  {
    criterion: 'Pathway Depth',
    traditional: 'Brief job summaries disconnected from school and degree stages.',
    avenza: '5-step structured roadmaps from academic foundations to career entry.',
  },
  {
    criterion: 'Privacy & Access',
    traditional: 'Forced sign-up funnels, lead capture, or paywalled reports.',
    avenza: 'Browse and preview results as a guest; create an account only to store progress on the server.',
  },
];

export default function About() {
  useDocumentTitle('About | Avenza');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCareerStats()
      .then((data) => { if (active) setStats(data); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const careerCount = stats?.careerCount ?? listCareers().length;
  const roadmapStepCount = stats?.roadmapStepCount ?? null;

  return (
    <div className="about-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container about-container">
        {/* Hero */}
        <motion.header
          className="about-hero"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <span className="section-kicker">About AVENZA</span>

          <h1 className="about-title">
            Replacing career guesswork with{' '}
            <span className="text-gradient">explainable clarity.</span>
          </h1>

          <p className="about-subtitle">
            Choosing a field after school shouldn&apos;t rely on hearsay or scattered forums. AVENZA connects what you genuinely enjoy and excel at with structured career pathways, then stores your plan in a secure account.
          </p>

          <div className="about-stats-strip">
            <div className="about-stat-tile surface-card">
              <strong>{careerCount}</strong>
              <span>Career Roadmaps</span>
              <small>
                {roadmapStepCount
                  ? `${roadmapStepCount} structured learning steps in MySQL`
                  : 'MySQL-backed career catalogue'}
              </small>
            </div>
            <div className="about-stat-tile surface-card">
              <strong>5</strong>
              <span>Scoring Vectors</span>
              <small>Stream, Interests, Skills, Goal &amp; Preferences, Marks</small>
            </div>
            <div className="about-stat-tile surface-card">
              <strong>6</strong>
              <span>Assessment Steps</span>
              <small>Guest draft saved locally; results stored per account</small>
            </div>
            <div className="about-stat-tile surface-card">
              <strong>100%</strong>
              <span>Server-Verified</span>
              <small>Protected sessions, encrypted credentials &amp; role-based access</small>
            </div>
          </div>
        </motion.header>

        {/* Visual Methodology Pipeline */}
        <section className="about-section" aria-labelledby="pipeline-heading">
          <div className="about-section-head">
            <span className="section-kicker">How Decisions Are Formed</span>
            <h2 id="pipeline-heading">Inside the AVENZA Intelligence Pipeline</h2>
            <p>
              Instead of locking students into static buckets, every recommendation is synthesized from five transparent inputs.
            </p>
          </div>

          <div className="pipeline-grid">
            {PIPELINE_STAGES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.stage}
                  className="pipeline-card surface-card"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                >
                  <div className="pipeline-card-top">
                    <span className="pipeline-icon">
                      <Icon size={20} />
                    </span>
                    <span className="pipeline-stage-tag">{item.stage}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Comparison Matrix */}
        <section className="about-section" aria-labelledby="comparison-heading">
          <div className="about-section-head">
            <span className="section-kicker">Why It Matters</span>
            <h2 id="comparison-heading">Built for Students, Not Lead Funnels</h2>
          </div>

          <div className="comparison-table-card surface-card">
            <div className="comparison-table-head">
              <span>Dimension</span>
              <span className="col-bad">Traditional Counseling</span>
              <span className="col-good">AVENZA Platform</span>
            </div>
            {COMPARISON_ROWS.map((row) => (
              <div key={row.criterion} className="comparison-table-row">
                <div className="row-criterion">{row.criterion}</div>
                <div className="row-bad">
                  <XCircle size={16} />
                  <span>{row.traditional}</span>
                </div>
                <div className="row-good">
                  <CheckCircle2 size={16} />
                  <span>{row.avenza}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & Next Steps Card */}
        <section className="about-cta-panel surface-card">
          <div className="about-cta-copy">
            <span className="section-kicker">Account Security</span>
            <h2>Your plan is stored securely in your account.</h2>
            <p>
              Assessment answers, profile updates, and bookmarked careers remain synced to your account across devices instead of sitting only in one browser.
              Salary ranges in the catalogue are illustrative benchmarks, not verified offers.
            </p>
          </div>
          <div className="about-cta-actions">
            <Link to="/career-discovery" className="btn btn-primary btn-lg">
              <span>Start Assessment</span>
              <ArrowRight size={18} />
            </Link>
            <Link to="/career-recommendations" className="btn btn-secondary btn-lg">
              <span>View Recommendations</span>
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
