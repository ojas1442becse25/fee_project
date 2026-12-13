import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  GraduationCap,
  Loader2,
  Save,
  Sparkles,
  TrendingUp,
  Wallet,
  School,
  FileText,
} from 'lucide-react';
import { fetchCareer } from '../../services/careerService';
import { aiApi, roadmapApi } from '../../services/api';
import { selectIsAuthenticated, selectLatestResults } from '../../store/appSlice';
import useSavedCareers from '../../hooks/useSavedCareers';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import useAiAction from '../../hooks/useAiAction';
import AiGuidancePanel from '../../components/ai/AiGuidancePanel';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import SkillTag from '../../components/ui/SkillTag';
import MatchScore from '../../components/ui/MatchScore';
import NotFound from '../NotFound/NotFound';
import Footer from '../../components/home/Footer';
import './CareerDetails.css';

const CareerDetails = () => {
  const { careerSlug } = useParams();
  const [state, setState] = useState({ slug: '', career: null, error: '' });
  const [completedMap, setCompletedMap] = useState({});
  const [busyStep, setBusyStep] = useState(null);
  const [progressError, setProgressError] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('10');
  const [targetTimeline, setTargetTimeline] = useState('6 months');
  const [goalNote, setGoalNote] = useState('');
  const [savingAiRoadmap, setSavingAiRoadmap] = useState(false);
  const [savedAiState, setSavedAiState] = useState({ slug: '', id: null, error: '' });
  const explainAi = useAiAction(aiApi.explainMatch);
  const roadmapAi = useAiAction(aiApi.generateRoadmap);
  const { isSaved, toggleSave } = useSavedCareers();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const latest = useSelector(selectLatestResults);

  useEffect(() => {
    const controller = new AbortController();
    fetchCareer(careerSlug, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ slug: careerSlug, career: data, error: '' });
        }
      })
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') {
          setState({
            slug: careerSlug,
            career: null,
            error: fetchError.message || 'Career could not be loaded.',
          });
        }
      });
    return () => controller.abort();
  }, [careerSlug]);

  useEffect(() => {
    if (!isAuthenticated || !careerSlug) return undefined;
    let active = true;
    roadmapApi.detail(careerSlug)
      .then((data) => {
        if (!active) return;
        const map = {};
        for (const step of data?.steps ?? []) {
          map[step.id] = Boolean(step.completed);
        }
        setCompletedMap(map);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [careerSlug, isAuthenticated]);

  const loading = state.slug !== careerSlug;
  const career = state.slug === careerSlug ? state.career : null;
  const error = state.slug === careerSlug ? state.error : '';

  useDocumentTitle(career ? `${career.title} | Avenza` : 'Career | Avenza');

  const toggleRoadmapStep = async (step) => {
    if (!isAuthenticated || !step?.id) return;
    const currentDone = Boolean(completedMap[step.id] ?? step.completed);
    setBusyStep(step.id);
    setProgressError('');
    try {
      const result = await roadmapApi.toggleStep(step.id, !currentDone);
      setCompletedMap((prev) => ({ ...prev, [step.id]: Boolean(result.completed) }));
    } catch (toggleError) {
      setProgressError(toggleError.message || 'Roadmap progress could not be updated.');
    } finally {
      setBusyStep(null);
    }
  };

  const personalMatch = useMemo(() => {
    if (!career) return null;
    if (career.matchScore !== undefined && career.matchScore !== null) {
      return {
        matchScore: career.matchScore,
        matchDetails: career.matchDetails,
        matchReasons: career.matchReasons ?? [],
        personalReason: career.personalReason,
      };
    }
    return latest?.results?.find((item) => item.slug === career.slug) ?? null;
  }, [career, latest]);

  if (loading) {
    return (
      <div className="career-detail-page page-backdrop">
        <div className="page-grid-overlay" aria-hidden="true" />
        <div className="container detail-container" style={{ paddingTop: '6.5rem', paddingBottom: '4rem' }}>
          <CatalogSkeleton variant="rows" count={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return <NotFound message={error} />;
  }

  if (!career) {
    return <NotFound message={`No career found for "${careerSlug}".`} />;
  }

  const saved = isSaved(career.id);
  const steps = career.roadmap?.steps ?? [];
  const completedCount = isAuthenticated
    ? steps.filter((step) => Boolean(completedMap[step.id] ?? step.completed)).length
    : 0;
  const completionPct = steps.length
    ? Math.round((completedCount / steps.length) * 100)
    : 0;
  const factorBars = personalMatch?.matchDetails
    ? [
        ['Academic Stream', personalMatch.matchDetails.stream, 25],
        ['Interests', personalMatch.matchDetails.interests, 25],
        ['Strengths & Skills', personalMatch.matchDetails.skills, 25],
        ['Goal & Preferences', personalMatch.matchDetails.goal, 15],
        ['Marks Benchmark', personalMatch.matchDetails.marks, 10],
      ]
    : [];

  return (
    <div className="career-detail-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <motion.div
        className="container-narrow detail-container"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="detail-nav-row">
          <Link to="/careers" className="back-link">
            <ArrowLeft size={16} />
            <span>Back to Career Explorer</span>
          </Link>
          <Link to="/career-recommendations" className="back-link">
            <span>View Recommendations</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <header className="detail-header surface-card">
          <div className="detail-header-top">
            <div className="detail-title-block">
              <span className="detail-category">{career.category}</span>
              <h1 className="detail-title">{career.title}</h1>
              {career.isDemo && (
                <span className="illustrative-badge">
                  Illustrative sample profile · salary and fees are demo figures
                </span>
              )}
            </div>
            <div className="detail-header-actions">
              <button
                type="button"
                className={`btn btn-secondary ${saved ? 'saved' : ''}`}
                onClick={() => toggleSave(career)}
                aria-pressed={saved}
              >
                {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                <span>{saved ? 'Saved to Dashboard' : 'Save Career'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => explainAi.run({ careerSlug: career.slug })}
                disabled={explainAi.loading}
              >
                <Bot size={17} />
                <span>{explainAi.loading ? 'Explaining…' : 'Explain My Match'}</span>
              </button>
            </div>
          </div>

          <p className="detail-description">{career.description}</p>

          {(explainAi.loading || explainAi.error || explainAi.data?.careerSlug === career.slug) && (
            <AiGuidancePanel
              title={`Explain My Match · ${career.title}`}
              mode={explainAi.data?.mode}
              model={explainAi.data?.model}
              notice={explainAi.data?.notice}
              disclaimer={explainAi.data?.disclaimer}
              loading={explainAi.loading}
              loadingText="Evaluating profile strengths, missing skills, and scoring factors…"
              error={explainAi.error}
              onRetry={explainAi.retry}
              onClose={explainAi.reset}
            >
              {explainAi.data?.explanation && (
                <>
                  <p className="ai-guidance-summary">
                    {explainAi.data.matchScore !== null && explainAi.data.matchScore !== undefined
                      ? `Calculated compatibility score: ${explainAi.data.matchScore}/100. `
                      : ''}
                    {explainAi.data.explanation.summary}
                  </p>
                  <div className="ai-guidance-cols">
                    <div className="ai-guidance-box">
                      <h4>Why It Matches &amp; Factors</h4>
                      <ul>
                        {explainAi.data.explanation.whyItMatches.map((item) => <li key={item}>{item}</li>)}
                        {explainAi.data.explanation.contributingFactors.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    </div>
                    <div className="ai-guidance-box">
                      <h4>Strengths, Gaps &amp; Next Steps</h4>
                      <ul>
                        {explainAi.data.explanation.existingStrengths.map((item) => <li key={`s-${item}`}>Strength: {item}</li>)}
                        {explainAi.data.explanation.missingSkills.map((item) => <li key={`m-${item}`}>Missing skill: {item}</li>)}
                        {explainAi.data.explanation.recommendedNextSteps.map((item) => <li key={`n-${item}`}>{item}</li>)}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </AiGuidancePanel>
          )}

          <div className="detail-metrics">
            <div className="detail-metric">
              <span className="metric-icon-box"><Wallet size={18} /></span>
              <div>
                <span className="detail-metric-label">Sample Salary Range</span>
                <span className="detail-metric-value">{career.salary}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box"><TrendingUp size={18} /></span>
              <div>
                <span className="detail-metric-label">Growth Outlook</span>
                <span className="detail-metric-value">{career.growth}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box"><BarChart3 size={18} /></span>
              <div>
                <span className="detail-metric-label">Difficulty</span>
                <span className="detail-metric-value">{career.difficulty}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box"><Award size={18} /></span>
              <div>
                <span className="detail-metric-label">Benchmark Marks</span>
                <span className="detail-metric-value">{career.minimumMarks}%+</span>
              </div>
            </div>
          </div>
        </header>

        {personalMatch && (
          <section className="detail-personal surface-card" aria-label="Your compatibility breakdown">
            <div className="personal-top-row">
              <div className="personal-score-box">
                <MatchScore score={personalMatch.matchScore} size={86} />
                <span className="personal-score-label">Your Match</span>
              </div>
              <div className="personal-text">
                <span className="section-kicker">Compatibility Insights</span>
                <p className="personal-reason-detail">{personalMatch.personalReason}</p>
                <ul className="personal-tags">
                  {(personalMatch.matchReasons ?? []).map((reason) => (
                    <li key={reason}>
                      <Check size={14} />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {factorBars.length > 0 && (
              <div className="detail-factor-bars">
                {factorBars.map(([label, pts, max]) => (
                  <div key={label} className="detail-factor-item">
                    <div className="detail-factor-head">
                      <span>{label}</span>
                      <code>{pts}/{max}</code>
                    </div>
                    <div className="detail-factor-track">
                      <div
                        className="detail-factor-fill"
                        style={{ width: `${Math.round((pts / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="detail-split-grid">
          <section className="detail-section surface-card">
            <h2 className="section-heading">Required Skills</h2>
            <div className="skills-tag-list">
              {(career.requiredSkills ?? []).map((skill) => (
                <SkillTag key={skill}>{skill}</SkillTag>
              ))}
            </div>
            {(career.tools ?? []).length > 0 && (
              <>
                <h3 className="section-subheading">Tools &amp; Supporting Skills</h3>
                <div className="skills-tag-list">
                  {career.tools.map((tool) => (
                    <SkillTag key={tool}>{tool}</SkillTag>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="detail-section surface-card">
            <h2 className="section-heading">Recommended Streams</h2>
            <div className="stream-tags">
              {(career.recommendedStreams ?? []).map((stream) => (
                <SkillTag key={stream} variant="stream">{stream}</SkillTag>
              ))}
            </div>
            {career.durationYears && (
              <p className="detail-meta-line">Typical duration: {career.durationYears} years</p>
            )}
          </section>
        </div>

        <div className="detail-split-grid">
          <section className="detail-section surface-card">
            <h2 className="section-heading"><FileText size={18} className="heading-icon" /><span>Eligibility</span></h2>
            <p className="detail-outlook">{career.eligibility}</p>
          </section>
          <section className="detail-section surface-card">
            <h2 className="section-heading"><GraduationCap size={18} className="heading-icon" /><span>Qualifications</span></h2>
            <p className="detail-outlook">{career.qualifications}</p>
          </section>
        </div>

        <section className="detail-section surface-card">
          <div className="roadmap-section-head">
            <div>
              <span className="pane-tag">Milestone Progression</span>
              <h2 className="section-heading">
                <Compass size={20} className="heading-icon" />
                <span>{career.title} Learning Roadmap</span>
              </h2>
            </div>
            <span className="roadmap-stage-count">{steps.length} Steps</span>
          </div>

          {steps.length === 0 ? (
            <p className="detail-outlook">A roadmap has not been published for this career yet.</p>
          ) : (
            <>
              <div className="detail-roadmap-progress">
                <div className="detail-roadmap-progress-head">
                  {isAuthenticated ? (
                    <>
                      <span>
                        <strong>{completedCount}</strong> of <strong>{steps.length}</strong> milestones completed
                      </span>
                      <span className="catalog-meta-pill emerald">{completionPct}% complete</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in to track your step-by-step progress in MySQL.</span>
                      <Link to="/login" className="catalog-link">
                        Sign in to track <ArrowRight size={13} />
                      </Link>
                    </>
                  )}
                </div>
                {isAuthenticated && (
                  <div className="progress-track" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${completionPct}%` }} />
                  </div>
                )}
                {progressError && <p className="catalog-error" role="alert">{progressError}</p>}
              </div>

              <div className="ai-roadmap-builder">
                <div>
                  <span className="pane-tag">AI Study Planner</span>
                  <h3 className="section-subheading">Generate a personalized roadmap with Gemini AI</h3>
                  <p className="detail-muted">
                    Tailored to your saved strengths and study time. The catalogue roadmap below is never overwritten.
                  </p>
                </div>

                <div className="ai-roadmap-inputs">
                  <label className="catalog-field">
                    <span>Weekly hours</span>
                    <input
                      type="number"
                      min="1"
                      max="80"
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(e.target.value)}
                    />
                  </label>
                  <label className="catalog-field">
                    <span>Target timeline</span>
                    <input
                      value={targetTimeline}
                      onChange={(e) => setTargetTimeline(e.target.value)}
                      placeholder="e.g. 6 months"
                      maxLength={80}
                    />
                  </label>
                  <label className="catalog-field">
                    <span>Focus goal (optional)</span>
                    <input
                      value={goalNote}
                      onChange={(e) => setGoalNote(e.target.value)}
                      placeholder="e.g. Portfolio projects & internships"
                      maxLength={300}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={roadmapAi.loading}
                    onClick={() => {
                      setSavedAiState({ slug: career.slug, id: null, error: '' });
                      roadmapAi.run({
                        careerSlug: career.slug,
                        weeklyHours: weeklyHours ? Number(weeklyHours) : null,
                        targetTimeline,
                        goalNote,
                      });
                    }}
                  >
                    {roadmapAi.loading ? <Loader2 size={14} className="spinning" /> : <Bot size={14} />}
                    <span>Generate AI Roadmap</span>
                  </button>
                </div>

                {(roadmapAi.loading || roadmapAi.error || roadmapAi.data?.careerSlug === career.slug) && (
                  <AiGuidancePanel
                    title={roadmapAi.data?.roadmap?.title || 'Personalized AI Roadmap'}
                    mode={roadmapAi.data?.mode}
                    model={roadmapAi.data?.model}
                    notice={roadmapAi.data?.notice}
                    disclaimer={roadmapAi.data?.disclaimer}
                    loading={roadmapAi.loading}
                    loadingText="Building personalized milestones from the catalogue roadmap…"
                    error={roadmapAi.error}
                    onRetry={roadmapAi.retry}
                    onClose={roadmapAi.reset}
                  >
                    {roadmapAi.data?.roadmap && (
                      <>
                        <p className="ai-guidance-summary">{roadmapAi.data.roadmap.summary}</p>
                        <div className="ai-generated-step-list">
                          {roadmapAi.data.roadmap.steps.map((step) => (
                            <div key={step.stepNumber} className="ai-generated-step-item">
                              <div className="roadmap-head">
                                <strong>{String(step.stepNumber).padStart(2, '0')} · {step.title}</strong>
                                <span className="roadmap-duration">{step.estimatedDuration}</span>
                              </div>
                              <p className="roadmap-detail">{step.description}</p>
                              <p className="roadmap-extra">
                                <span>Objective: {step.objective}</span>
                                <span>Activity: {step.practicalActivity}</span>
                              </p>
                            </div>
                          ))}
                        </div>

                        {savedAiState.slug === career.slug && savedAiState.error && (
                          <p className="catalog-error" role="alert">{savedAiState.error}</p>
                        )}

                        <div className="ai-roadmap-save-row">
                          {isAuthenticated ? (
                            savedAiState.slug === career.slug && savedAiState.id ? (
                              <span className="catalog-meta-pill emerald">
                                <CheckCircle2 size={13} /> Saved to MySQL · <Link to="/dashboard/roadmaps" className="catalog-link">View in Dashboard</Link>
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={savingAiRoadmap}
                                onClick={async () => {
                                  setSavingAiRoadmap(true);
                                  setSavedAiState({ slug: career.slug, id: null, error: '' });
                                  try {
                                    const res = await aiApi.saveRoadmap({
                                      careerSlug: career.slug,
                                      title: roadmapAi.data.roadmap.title,
                                      summary: roadmapAi.data.roadmap.summary,
                                      weeklyHours: roadmapAi.data.weeklyHours,
                                      targetTimeline: roadmapAi.data.targetTimeline,
                                      modelUsed: roadmapAi.data.model,
                                      steps: roadmapAi.data.roadmap.steps,
                                    });
                                    setSavedAiState({ slug: career.slug, id: res?.roadmap?.id ?? 'saved', error: '' });
                                  } catch (err) {
                                    setSavedAiState({
                                      slug: career.slug,
                                      id: null,
                                      error: err?.message || 'Personalized roadmap could not be saved.',
                                    });
                                  } finally {
                                    setSavingAiRoadmap(false);
                                  }
                                }}
                              >
                                {savingAiRoadmap ? <Loader2 size={14} className="spinning" /> : <Save size={14} />}
                                <span>Save Personalized Roadmap</span>
                              </button>
                            )
                          ) : (
                            <Link to="/login" className="catalog-link">
                              Sign in to save generated roadmaps to your MySQL workspace <ArrowRight size={13} />
                            </Link>
                          )}
                        </div>
                      </>
                    )}
                  </AiGuidancePanel>
                )}
              </div>

              <div className="roadmap">
                {steps.map((step, index) => {
                  const isDone = isAuthenticated && Boolean(completedMap[step.id] ?? step.completed);
                  return (
                    <motion.div
                      key={step.id ?? step.stepNo}
                      className="roadmap-step"
                      initial={{ opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.08, duration: 0.35 }}
                    >
                      <div className="roadmap-marker">
                        <span className="roadmap-index">{String(index + 1).padStart(2, '0')}</span>
                        {index < steps.length - 1 && <span className="roadmap-rail" aria-hidden="true" />}
                      </div>
                      <div className="roadmap-content">
                        <div className="roadmap-head">
                          <span className="roadmap-stage">{step.title}</span>
                          <span className="roadmap-duration">
                            {step.durationWeeks ? `${step.durationWeeks} weeks` : 'Flexible'}
                          </span>
                        </div>
                        <p className="roadmap-detail">{step.description}</p>
                        {(step.resource || step.activity) && (
                          <p className="roadmap-extra">
                            {step.activity && <span>Activity: {step.activity}</span>}
                            {step.resource && <span>Resource: {step.resource}</span>}
                          </p>
                        )}
                        {isAuthenticated && step.id && (
                          <button
                            type="button"
                            className={`roadmap-step-toggle ${isDone ? 'done' : ''}`}
                            onClick={() => toggleRoadmapStep(step)}
                            disabled={busyStep === step.id}
                            aria-pressed={isDone}
                          >
                            {busyStep === step.id ? (
                              <Loader2 size={14} className="spinning" />
                            ) : isDone ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <Circle size={14} />
                            )}
                            <span>{isDone ? 'Completed' : 'Mark step complete'}</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {(career.exams?.length > 0 || career.courses?.length > 0) && (
          <div className="detail-split-grid">
            <section className="detail-section surface-card">
              <h2 className="section-heading">Entrance Exams</h2>
              {career.exams?.length ? (
                <ul className="detail-link-list">
                  {career.exams.map((exam) => (
                    <li key={exam.exam_id ?? exam.name}>{exam.name}</li>
                  ))}
                </ul>
              ) : <p className="detail-outlook">No specific exam is mapped to this career.</p>}
            </section>
            <section className="detail-section surface-card">
              <h2 className="section-heading">Relevant Courses</h2>
              {career.courses?.length ? (
                <ul className="detail-link-list">
                  {career.courses.map((course) => (
                    <li key={course.course_id ?? course.name}>{course.name}</li>
                  ))}
                </ul>
              ) : <p className="detail-outlook">No course mapping is available.</p>}
            </section>
          </div>
        )}

        {(career.colleges?.length > 0 || career.related?.length > 0) && (
          <div className="detail-split-grid">
            <section className="detail-section surface-card">
              <h2 className="section-heading"><School size={18} className="heading-icon" /><span>Sample Colleges</span></h2>
              <ul className="detail-link-list">
                {career.colleges?.map((college) => (
                  <li key={college.college_id}>
                    {college.name} <span className="detail-muted">· {college.city}, {college.state}</span>
                  </li>
                ))}
              </ul>
              <Link to="/colleges" className="btn btn-secondary btn-sm">Open College Finder</Link>
            </section>
            <section className="detail-section surface-card">
              <h2 className="section-heading">Related Careers</h2>
              <div className="related-career-tags">
                {career.related?.map((item) => (
                  <Link key={item.slug} to={`/career/${item.slug}`} className="related-career-tag">
                    {item.title}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        )}

        <div className="detail-cta surface-card">
          <div className="detail-cta-copy">
            <Sparkles size={20} />
            <div>
              <strong>Want to measure your personal fit for {career.title}?</strong>
              <p>Complete the 6-step assessment to score every career in the catalogue out of 100.</p>
            </div>
          </div>
          <Link to="/career-discovery" className="btn btn-primary">
            <span>Take Career Assessment</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </motion.div>

      <Footer />
    </div>
  );
};

export default CareerDetails;
