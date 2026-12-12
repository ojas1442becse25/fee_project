import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Lock,
  Scale,
  Sliders,
  XCircle,
} from 'lucide-react';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import './FeaturesSection.css';

const SCORING_VECTORS = [
  { label: 'Academic Stream Match', points: 25, desc: 'Matches PCM, PCB, Commerce, Arts & Other prerequisites' },
  { label: 'Interests Alignment', points: 25, desc: 'Proportional overlap across 15 domain interest areas' },
  { label: 'Strengths & Required Skills', points: 25, desc: 'Compares your strengths against each role’s core skills' },
  { label: 'Goal & Preferences Fit', points: 15, desc: 'Weights goal sector, priorities, work style, and entrance exam alignment' },
  { label: 'Academic Marks Benchmark', points: 10, desc: 'Evaluates readiness against minimum catalog thresholds' },
];

const STREAMS = assessmentQuestions[1].streams;
const EXAMS = assessmentQuestions[4].exams;

export default function FeaturesSection() {
  return (
    <section className="features-bento-section" aria-label="Platform Architecture">
      <div className="container">
        <div className="section-heading-row">
          <div>
            <span className="eyebrow-pill">
              <Sliders size={12} />
              <span>Architecture &amp; Clarity</span>
            </span>
            <h2 className="section-heading-title">
              Built around explainable scoring, not black-box guesses.
            </h2>
          </div>
          <p className="section-heading-copy">
            Every recommendation shows exactly why it ranked where it did—backed by transparent weights and device-private state.
          </p>
        </div>

        <div className="bento-architecture-grid">
          {/* Card 1: Wide — Transparent 100-Point Scoring Breakdown */}
          <motion.div
            className="bento-panel bento-span-2"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45 }}
          >
            <div className="bento-panel-head">
              <div>
                <span className="bento-kicker">100-Point Model</span>
                <h3>Deterministic Weighted Scoring</h3>
              </div>
              <span className="bento-total-badge">100 pts total</span>
            </div>

            <div className="scoring-vector-list">
              {SCORING_VECTORS.map((vec) => (
                <div key={vec.label} className="vector-row">
                  <div className="vector-row-head">
                    <div>
                      <strong>{vec.label}</strong>
                      <p>{vec.desc}</p>
                    </div>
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

          {/* Card 2: Comparison vs Traditional Advice */}
          <motion.div
            className="bento-panel"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <span className="bento-kicker">
              <Scale size={13} />
              <span>Decision Quality</span>
            </span>
            <h3>Replacing Guesswork</h3>

            <div className="contrast-stack">
              <div className="contrast-group">
                <span className="contrast-label-bad">Typical Career Advice</span>
                <ul>
                  <li>
                    <XCircle size={15} />
                    <span>Generic labels without skill breakdowns</span>
                  </li>
                  <li>
                    <XCircle size={15} />
                    <span>Opaque scores you cannot audit</span>
                  </li>
                  <li>
                    <XCircle size={15} />
                    <span>Mandatory sign-up gates upfront</span>
                  </li>
                </ul>
              </div>

              <div className="contrast-group contrast-group-good">
                <span className="contrast-label-good">AVENZA Approach</span>
                <ul>
                  <li>
                    <CheckCircle2 size={15} />
                    <span>Point-by-point factor explanations</span>
                  </li>
                  <li>
                    <CheckCircle2 size={15} />
                    <span>4-stage milestone learning roadmaps</span>
                  </li>
                  <li>
                    <CheckCircle2 size={15} />
                    <span>Instant guest exploration &amp; comparison</span>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Stream & Entrance Exam Coverage */}
          <motion.div
            className="bento-panel"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, delay: 0.12 }}
          >
            <span className="bento-kicker">
              <GraduationCap size={13} />
              <span>Academic Scope</span>
            </span>
            <h3>Inclusive Across Streams</h3>
            <p className="bento-copy">
              Whether you are in Class 10, 11, 12, or College, roadmaps adapt to your stream and entrance exam track.
            </p>

            <div className="coverage-block">
              <span className="coverage-label">Supported Streams</span>
              <div className="coverage-pills">
                {STREAMS.map((stream) => (
                  <span key={stream} className="coverage-pill">
                    {stream}
                  </span>
                ))}
              </div>
            </div>

            <div className="coverage-block">
              <span className="coverage-label">Exam Contexts</span>
              <div className="coverage-pills">
                {EXAMS.map((exam) => (
                  <span key={exam} className="coverage-pill coverage-pill-muted">
                    {exam}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Card 4: Wide — Device-Private Workspace & Saved Shortlist */}
          <motion.div
            className="bento-panel bento-span-2 bento-workspace-panel"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, delay: 0.16 }}
          >
            <div className="workspace-panel-copy">
              <span className="bento-kicker">
                <Lock size={13} />
                <span>Private Workspace</span>
              </span>
              <h3>Save your shortlist &amp; resume anytime on this device.</h3>
              <p className="bento-copy">
                Auto-saved assessment progress, local demo accounts, editable academic profile preferences, and bookmarked career roadmaps powered by Redux Toolkit and LocalStorage.
              </p>
              <div className="workspace-panel-actions">
                <Link to="/career-discovery" className="btn btn-primary btn-sm">
                  <span>Launch Assessment</span>
                  <ArrowRight size={15} />
                </Link>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  <span>Create Demo Workspace</span>
                </Link>
              </div>
            </div>

            <div className="workspace-mini-ui" aria-hidden="true">
              <div className="mini-ui-row">
                <span>Assessment Draft</span>
                <span className="mini-ui-status">Auto-saved</span>
              </div>
              <div className="mini-ui-row">
                <span>Profile Sync</span>
                <span className="mini-ui-status mini-ui-status-blue">Redux + LocalStorage</span>
              </div>
              <div className="mini-ui-row">
                <span>Guest Migration</span>
                <span className="mini-ui-status">Preserved on sign up</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
