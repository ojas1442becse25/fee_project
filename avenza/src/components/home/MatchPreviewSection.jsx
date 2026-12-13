import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { getRecommendations } from '../../services/recommendationService';
import { recommendationApi } from '../../services/api';
import './MatchPreviewSection.css';

const SAMPLE_PROFILES = [
  {
    id: 'pcm-tech',
    label: 'PCM · Tech & AI',
    badge: 'Engineering Track',
    profile: {
      name: 'Aarav',
      education: '12th',
      stream: 'PCM',
      marks: 88,
      interests: ['Technology', 'Artificial Intelligence', 'Data Analysis', 'Mathematics'],
      skills: ['Programming', 'Problem Solving', 'Analytical Thinking', 'Mathematics'],
      priorities: ['High Salary', 'Innovation', 'Growth Opportunities'],
      workPreferences: ['Building Things', 'Solving Complex Problems', 'Working With Technology', 'Working With Data'],
      careerGoal: 'Technology',
      entranceExam: 'JEE',
    },
  },
  {
    id: 'pcb-med',
    label: 'PCB · Medicine & Bio',
    badge: 'Healthcare & Lab Track',
    profile: {
      name: 'Meera',
      education: '12th',
      stream: 'PCB',
      marks: 86,
      interests: ['Medicine', 'Biology', 'Research'],
      skills: ['Research', 'Analytical Thinking', 'Communication', 'Problem Solving'],
      priorities: ['Helping People', 'Job Security', 'Growth Opportunities'],
      workPreferences: ['Helping People', 'Solving Complex Problems', 'Researching & Discovering'],
      careerGoal: 'Medical',
      entranceExam: 'NEET',
    },
  },
  {
    id: 'com-arts',
    label: 'Commerce & Arts · Design & Strategy',
    badge: 'Business & Product Track',
    profile: {
      name: 'Rohan',
      education: '12th',
      stream: 'Commerce',
      marks: 81,
      interests: ['Business', 'Design', 'Data Analysis', 'Finance'],
      skills: ['Creativity', 'Analytical Thinking', 'Communication', 'Problem Solving'],
      priorities: ['Creativity', 'High Salary', 'Global Opportunities'],
      workPreferences: ['Creating Content', 'Leading Teams', 'Working With Data'],
      careerGoal: 'Business',
      entranceExam: 'CUET',
    },
  },
];

export default function MatchPreviewSection() {
  const [selectedId, setSelectedId] = useState(SAMPLE_PROFILES[0].id);
  const [previewState, setPreviewState] = useState({ id: null, results: null, engine: 'local' });

  const activePreset = SAMPLE_PROFILES.find((item) => item.id === selectedId) || SAMPLE_PROFILES[0];
  const localMatches = useMemo(
    () => getRecommendations(activePreset.profile, 3),
    [activePreset]
  );

  useEffect(() => {
    let active = true;
    recommendationApi.preview(activePreset.profile, 3)
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.results) && data.results.length) {
          setPreviewState({ id: activePreset.id, results: data.results, engine: 'server' });
        }
      })
      .catch(() => {
        if (active) setPreviewState({ id: activePreset.id, results: null, engine: 'local' });
      });
    return () => { active = false; };
  }, [activePreset]);

  const engine = previewState.id === activePreset.id ? previewState.engine : 'local';
  const matches = previewState.id === activePreset.id && previewState.results
    ? previewState.results
    : localMatches;

  return (
    <section className="match-preview-section" aria-label="Interactive Matching Preview">
      <div className="container">
        <div className="section-heading-row">
          <div>
            <span className="section-kicker">Match Engine</span>
            <h2 className="section-heading-title">
              See how your career matches are calculated.
            </h2>
          </div>
          <p className="section-heading-copy">
            Explore how your academic background, interests, strengths, and goals influence your career recommendations.
          </p>
        </div>

        <div className="match-simulator-window surface-card">
          <div className="simulator-toolbar">
            <div className="simulator-toolbar-meta">
              <span className={`simulator-status-dot${engine === 'server' ? ' online' : ''}`} aria-hidden="true" />
              <span className="simulator-title">
                <SlidersHorizontal size={13} />
                <span>{engine === 'server' ? 'Live Match Engine · Connected' : 'Offline Sample Preview · Demo Mode'}</span>
              </span>
            </div>
            <div className="simulator-presets" role="group" aria-label="Choose a sample student profile">
              {SAMPLE_PROFILES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-tab ${preset.id === selectedId ? 'active' : ''}`}
                  aria-pressed={preset.id === selectedId}
                  onClick={() => setSelectedId(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="simulator-body">
            {/* Left: Input Profile Telemetry */}
            <div className="simulator-input-pane">
              <div className="pane-header">
                <span className="pane-tag">{activePreset.badge}</span>
                <h3>Sample Input Profile</h3>
              </div>

              <dl className="profile-kv-grid">
                <div>
                  <dt>Academic Stream</dt>
                  <dd>{activePreset.profile.stream}</dd>
                </div>
                <div>
                  <dt>Marks Benchmark</dt>
                  <dd>{activePreset.profile.marks}%</dd>
                </div>
                <div>
                  <dt>Primary Goal</dt>
                  <dd>{activePreset.profile.careerGoal}</dd>
                </div>
              </dl>

              <div className="input-chip-group">
                <span className="chip-group-label">Selected Interests</span>
                <div className="chip-row">
                  {activePreset.profile.interests.map((interest) => (
                    <span key={interest} className="sim-chip sim-chip-blue">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              <div className="input-chip-group">
                <span className="chip-group-label">Core Strengths</span>
                <div className="chip-row">
                  {activePreset.profile.skills.map((skill) => (
                    <span key={skill} className="sim-chip sim-chip-cyan">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="simulator-cta-box">
                <p>Want scores computed from your own background?</p>
                <Link to="/career-discovery" className="btn btn-primary btn-sm">
                  <span>Run Your Assessment</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Right: Real Ranked Results Output */}
            <div className="simulator-output-pane">
              <div className="pane-header">
                <span className="pane-tag pane-tag-emerald">Top 3 Computed Matches</span>
                <h3>Ranked Career Output</h3>
              </div>

              <div className="sim-results-stack">
                {matches.map((career, idx) => (
                  <motion.div
                    key={`${selectedId}-${career.id}`}
                    className="sim-result-row"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.06 }}
                  >
                    <div className="sim-result-top">
                      <div className="sim-result-title-group">
                        <span className="sim-rank">#{idx + 1}</span>
                        <div>
                          <h4>{career.title}</h4>
                          <span className="sim-meta">
                            {career.category} · {career.salary} · {career.growth} growth
                          </span>
                        </div>
                      </div>

                      <div className="sim-score-pill">
                        <span>{career.matchScore}%</span>
                        <small>fit</small>
                      </div>
                    </div>

                    <p className="sim-reason">
                      <CheckCircle2 size={14} className="sim-reason-icon" />
                      <span>{career.personalReason}</span>
                    </p>

                    {idx === 0 && (
                      <div className="sim-factors-grid" aria-label="Score contribution breakdown">
                        {[
                          ['Stream', career.matchDetails.stream, 25],
                          ['Interests', career.matchDetails.interests, 25],
                          ['Skills', career.matchDetails.skills, 25],
                          ['Goal & Prefs', career.matchDetails.goal, 15],
                          ['Marks', career.matchDetails.marks, 10],
                        ].map(([factor, pts, max]) => (
                          <div key={factor} className="factor-mini">
                            <div className="factor-mini-head">
                              <span>{factor}</span>
                              <span>
                                {pts}/{max}
                              </span>
                            </div>
                            <div className="factor-mini-track">
                              <div
                                className="factor-mini-fill"
                                style={{ width: `${Math.round((pts / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="sim-row-footer">
                      <Link to={`/career/${career.slug}`} className="sim-roadmap-link">
                        <span>Open Roadmap &amp; Skills</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
