import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, GraduationCap, Sliders } from 'lucide-react';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import './FeaturesSection.css';

const SCORING_VECTORS = [
  { label: 'Academic Stream Fit', points: 25 },
  { label: 'Interest Alignment', points: 25 },
  { label: 'Skills & Strengths', points: 25 },
  { label: 'Goal & Preferences', points: 15 },
  { label: 'Academic Benchmark', points: 10 },
];

const STREAMS = assessmentQuestions[1].streams;
const EXAMS = assessmentQuestions[4].exams;

export default function FeaturesSection() {
  return (
    <section className="features-bento-section" aria-label="Platform Capabilities">
      <div className="container">
        <div className="section-heading-row">
          <div>
            <span className="section-kicker">Why AVENZA</span>
            <h2 className="section-heading-title">
              Explainable scoring, built around real student decisions.
            </h2>
          </div>
          <p className="section-heading-copy">
            Transparent factor weights, Indian entrance exam tracks, and persistent progress in one calm workspace.
          </p>
        </div>

        <div className="bento-architecture-grid">
          <motion.div
            className="bento-panel"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="bento-panel-head">
              <div>
                <span className="bento-kicker">
                  <Sliders size={13} />
                  <span>100-Point Model</span>
                </span>
                <h3>Auditable Fit Breakdown</h3>
              </div>
              <span className="bento-total-badge">100 pts</span>
            </div>

            <div className="scoring-vector-list">
              {SCORING_VECTORS.map((vec) => (
                <div key={vec.label} className="vector-row">
                  <div className="vector-row-head">
                    <strong>{vec.label}</strong>
                    <span className="vector-pts">{vec.points} pts</span>
                  </div>
                  <div className="vector-track">
                    <div
                      className="vector-fill"
                      style={{ width: `${vec.points * 4}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="bento-panel"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: 0.06 }}
          >
            <span className="bento-kicker">
              <GraduationCap size={13} />
              <span>Academic Scope</span>
            </span>
            <h3>All Streams &amp; Entrance Tracks</h3>
            <p className="bento-copy">
              Recommendations adapt across Class 10, 11, 12, and College milestones with connected colleges, exams, and scholarships.
            </p>

            <dl className="scope-dl">
              <div>
                <dt>Streams</dt>
                <dd>{STREAMS.join(' · ')}</dd>
              </div>
              <div>
                <dt>Exam Contexts</dt>
                <dd>{EXAMS.join(' · ')}</dd>
              </div>
              <div>
                <dt>Tools Included</dt>
                <dd>College Finder · Budget Planner · Career Switch</dd>
              </div>
            </dl>
          </motion.div>

          <motion.div
            className="bento-panel"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: 0.12 }}
          >
            <span className="bento-kicker">
              <Compass size={13} />
              <span>Student Workspace</span>
            </span>
            <h3>Save &amp; Revisit Anytime</h3>
            <p className="bento-copy">
              Complete your assessment as a guest first or create a free account to sync saved careers, milestone checkoffs, budgets, and AI guidance.
            </p>

            <div className="workspace-panel-actions bento-actions-bottom">
              <Link to="/career-discovery" className="btn btn-primary btn-sm">
                <span>Launch Assessment</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/features" className="btn btn-secondary btn-sm">
                <span>Explore Capabilities</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
