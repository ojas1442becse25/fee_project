import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Cpu, GitBranch, Milestone } from 'lucide-react';
import { getCareerBySlug } from '../../services/careerService';
import './RoadmapShowcase.css';

const PREVIEW_SLUGS = ['software-engineer', 'ai-engineer', 'ui-ux-designer', 'doctor'];

const FLOW_STEPS = [
  {
    num: '01',
    icon: Compass,
    title: 'Capture Academics & Traits',
    desc: 'Select your education stage, stream, marks, genuine interests, strengths, and career goals in six guided steps.',
  },
  {
    num: '02',
    icon: Cpu,
    title: 'Weighted Fit Evaluation',
    desc: 'Every role is scored out of 100 across stream fit, interest overlap, required skills, target goal, and academic prerequisites.',
  },
  {
    num: '03',
    icon: Milestone,
    title: 'Structured Execution Roadmap',
    desc: 'Inspect milestone stages from 10th–12th foundations through degree selection, specialization, and early career entry.',
  },
];

export default function RoadmapShowcase() {
  const [activeSlug, setActiveSlug] = useState(PREVIEW_SLUGS[0]);
  const career = getCareerBySlug(activeSlug);

  return (
    <section id="how-it-works" className="roadmap-showcase-section" aria-label="Assessment and Roadmap Flow">
      <div className="container">
        <div className="roadmap-showcase-grid">
          {/* Left: 3-Stage Process */}
          <div className="flow-column">
            <span className="eyebrow-pill">
              <GitBranch size={12} />
              <span>How AVENZA Works</span>
            </span>
            <h2 className="section-heading-title">
              From self-discovery to a concrete learning roadmap.
            </h2>
            <p className="flow-intro">
              Instead of vague personality labels, AVENZA maps your profile to tangible academic stages, core tools, and career milestones.
            </p>

            <ol className="flow-step-list">
              {FLOW_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.num} className="flow-step-item">
                    <div className="flow-step-marker">
                      <Icon size={18} />
                    </div>
                    <div className="flow-step-copy">
                      <span className="flow-step-num">Step {step.num}</span>
                      <h3>{step.title}</h3>
                      <p>{step.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="flow-actions">
              <Link to="/career-discovery" className="btn btn-primary">
                <span>Start 6-Step Assessment</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/features" className="btn btn-secondary">
                <span>Explore Full Capabilities</span>
              </Link>
            </div>
          </div>

          {/* Right: Interactive Roadmap.sh-style Preview */}
          <div className="roadmap-preview-panel surface-card">
            <div className="roadmap-preview-header">
              <div>
                <span className="pane-tag">Interactive Roadmap Preview</span>
                <h3>{career.title} Trajectory</h3>
              </div>
              <span className="difficulty-chip">{career.difficulty} Difficulty</span>
            </div>

            <div className="roadmap-switcher" role="tablist" aria-label="Select sample roadmap">
              {PREVIEW_SLUGS.map((slug) => {
                const item = getCareerBySlug(slug);
                return (
                  <button
                    key={slug}
                    type="button"
                    role="tab"
                    aria-selected={activeSlug === slug}
                    className={`roadmap-tab ${activeSlug === slug ? 'active' : ''}`}
                    onClick={() => setActiveSlug(slug)}
                  >
                    {item.title}
                  </button>
                );
              })}
            </div>

            <div className="roadmap-tree">
              {career.roadmap.map((node, index) => (
                <motion.div
                  key={`${career.slug}-${node.stage}`}
                  className="roadmap-tree-node"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.05 }}
                >
                  <div className="tree-rail" aria-hidden="true">
                    <span className="tree-node-badge">{String(index + 1).padStart(2, '0')}</span>
                    {index < career.roadmap.length - 1 && <span className="tree-connector" />}
                  </div>
                  <div className="tree-node-card">
                    <div className="tree-node-head">
                      <h4>{node.stage}</h4>
                      <span className="tree-duration">{node.duration}</span>
                    </div>
                    <p>{node.detail}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="roadmap-preview-footer">
              <div className="roadmap-meta-pills">
                <span>Streams: {career.recommendedStreams.join(', ')}</span>
                <span>Min Marks: {career.minimumMarks}%</span>
              </div>
              <Link to={`/career/${career.slug}`} className="sim-roadmap-link">
                <span>Full {career.title} Profile</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
