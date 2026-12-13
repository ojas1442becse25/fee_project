import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, Compass, Layers } from 'lucide-react';
import { getCareerBySlug } from '../../services/careerService';
import { roadmapApi } from '../../services/api';
import './RoadmapShowcase.css';

const PREVIEW_SLUGS = ['software-engineer', 'ai-engineer', 'ui-ux-designer', 'doctor'];

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Capture Profile & Traits',
    detail: 'Stream, marks benchmark, interests, core strengths, and goals across six guided steps.',
  },
  {
    num: '02',
    title: 'Weighted 100-Pt Scoring',
    detail: 'Every recommendation exposes exact factor weights with zero hidden black-box math.',
  },
  {
    num: '03',
    title: 'Milestone Study Tracker',
    detail: 'Structured stages, weekly estimates, activities, and resources persisted in MySQL.',
  },
];

export default function RoadmapShowcase() {
  const [activeSlug, setActiveSlug] = useState(PREVIEW_SLUGS[0]);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [liveCareers, setLiveCareers] = useState({});

  useEffect(() => {
    let active = true;
    Promise.all(PREVIEW_SLUGS.map(async (slug) => {
      try {
        const detail = await roadmapApi.detail(slug);
        const base = getCareerBySlug(slug);
        return [slug, {
          slug,
          title: detail.career?.title ?? base?.title ?? slug,
          difficulty: detail.career?.difficulty ?? base?.difficulty ?? 'Structured',
          recommendedStreams: detail.career?.recommendedStreams ?? base?.recommendedStreams ?? [],
          minimumMarks: detail.career?.minimumMarks ?? base?.minimumMarks ?? null,
          roadmap: (detail.steps ?? []).map((step) => ({
            stage: step.title,
            weeks: Number(step.durationWeeks) || 0,
            duration: step.durationWeeks ? `${step.durationWeeks} weeks` : 'Flexible',
            detail: step.description,
            activity: step.activity || '',
            resource: step.resource || '',
          })),
        }];
      } catch {
        return null;
      }
    })).then((entries) => {
      if (!active) return;
      const merged = {};
      for (const entry of entries) {
        if (entry) merged[entry[0]] = entry[1];
      }
      setLiveCareers(merged);
    });
    return () => { active = false; };
  }, []);

  const career = liveCareers[activeSlug] ?? getCareerBySlug(activeSlug);
  const steps = career?.roadmap ?? [];

  if (!steps.length) return null;

  const safeIdx = Math.min(activeStepIdx, steps.length - 1);
  const activeStep = steps[safeIdx];
  const totalWeeks = steps.reduce((sum, item) => sum + (Number(item.weeks) || 0), 0);

  const selectTrack = (slug) => {
    setActiveSlug(slug);
    setActiveStepIdx(0);
  };

  return (
    <section id="how-it-works" className="roadmap-showcase-section" aria-label="Assessment and Roadmap Flow">
      <div className="container">
        <div className="section-heading-row">
          <div>
            <span className="section-kicker">Career Roadmaps</span>
            <h2 className="section-heading-title">
              From self-discovery to a structured preparation plan.
            </h2>
          </div>
          <p className="section-heading-copy">
            Inspect sequenced study milestones, hands-on activities, and entrance prerequisites across real student tracks.
          </p>
        </div>

        {/* Compact 3-Step Workflow Summary Bar */}
        <ol className="roadmap-process-bar" aria-label="Platform workflow stages">
          {PROCESS_STEPS.map((item) => (
            <li key={item.num} className="roadmap-process-item">
              <span className="roadmap-process-num">{item.num}</span>
              <div className="roadmap-process-copy">
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Interactive Milestone Explorer */}
        <div className="roadmap-explorer surface-card">
          <aside className="roadmap-track-rail" aria-label="Career tracks">
            <div className="roadmap-rail-head">
              <span>Sample Career Tracks</span>
              <small>{PREVIEW_SLUGS.length} featured</small>
            </div>

            <div className="roadmap-track-list" role="tablist" aria-label="Select sample roadmap">
              {PREVIEW_SLUGS.map((slug) => {
                const item = liveCareers[slug] ?? getCareerBySlug(slug);
                const isSelected = activeSlug === slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`roadmap-track-btn${isSelected ? ' active' : ''}`}
                    onClick={() => selectTrack(slug)}
                  >
                    <span className="track-btn-title">{item?.title ?? slug}</span>
                    <span className="track-btn-meta">
                      {(item?.recommendedStreams ?? []).slice(0, 2).join(', ') || 'All Streams'}
                      {item?.minimumMarks ? ` · ${item.minimumMarks}%+` : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="roadmap-rail-cta">
              <Link to="/career-discovery" className="btn btn-primary btn-sm">
                <span>Start 6-Step Assessment</span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/careers" className="roadmap-all-link">
                <Layers size={14} />
                <span>Browse All 60 Careers</span>
              </Link>
            </div>
          </aside>

          <div className="roadmap-stage-pane">
            <div className="roadmap-stage-topbar">
              <div>
                <h3 className="roadmap-stage-career">{career.title}</h3>
                <div className="roadmap-stage-specs">
                  <span><Compass size={13} /> {career.difficulty || 'Structured'} level</span>
                  {career.minimumMarks ? <span>Min {career.minimumMarks}% benchmark</span> : null}
                  {totalWeeks > 0 ? <span><Clock size={13} /> {totalWeeks} weeks total</span> : null}
                  <span>Streams: {(career.recommendedStreams ?? []).join(', ') || 'Open'}</span>
                </div>
              </div>
              <Link to={`/career/${career.slug}`} className="sim-roadmap-link">
                <span>Open Full Career</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* Interactive Connected Step Rail */}
            <div className="roadmap-step-rail" role="tablist" aria-label={`${career.title} milestones`}>
              {steps.map((node, index) => {
                const active = index === safeIdx;
                const passed = index < safeIdx;
                return (
                  <button
                    key={`${career.slug}-${node.stage}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`step-rail-node${active ? ' active' : ''}${passed ? ' passed' : ''}`}
                    onClick={() => setActiveStepIdx(index)}
                  >
                    <span className="step-rail-num">{String(index + 1).padStart(2, '0')}</span>
                    <span className="step-rail-label">{node.stage}</span>
                  </button>
                );
              })}
            </div>

            {/* Focused Active Milestone Detail Panel */}
            <div className="roadmap-inspector" role="tabpanel">
              <div className="roadmap-inspector-head">
                <div className="roadmap-inspector-title-wrap">
                  <span className="roadmap-milestone-tag">
                    Milestone {String(safeIdx + 1).padStart(2, '0')} of {String(steps.length).padStart(2, '0')}
                  </span>
                  <h4>{activeStep.stage}</h4>
                </div>
                <span className="roadmap-duration-chip">
                  <Clock size={13} />
                  <span>{activeStep.duration}</span>
                </span>
              </div>

              <p className="roadmap-inspector-desc">{activeStep.detail}</p>

              {(activeStep.activity || activeStep.resource) && (
                <div className="roadmap-inspector-extras">
                  {activeStep.activity && (
                    <div className="inspector-extra-box">
                      <span className="extra-box-label">
                        <CheckCircle2 size={13} />
                        <span>Practical Deliverable</span>
                      </span>
                      <p>{activeStep.activity}</p>
                    </div>
                  )}
                  {activeStep.resource && (
                    <div className="inspector-extra-box">
                      <span className="extra-box-label">
                        <BookOpen size={13} />
                        <span>Study Resource</span>
                      </span>
                      <p>{activeStep.resource}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="roadmap-inspector-nav">
                <div className="inspector-dots" aria-hidden="true">
                  {steps.map((s, idx) => (
                    <span key={`${career.slug}-dot-${s.stage}`} className={idx === safeIdx ? 'active' : ''} />
                  ))}
                </div>
                <div className="inspector-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={safeIdx === 0}
                    onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                  >
                    <ArrowLeft size={14} />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={safeIdx >= steps.length - 1}
                    onClick={() => setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                  >
                    <span>Next Stage</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
