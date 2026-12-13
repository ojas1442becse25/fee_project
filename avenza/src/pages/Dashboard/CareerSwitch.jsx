import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Loader2, ArrowRight, ArrowLeftRight, CheckCircle2, AlertTriangle, Sparkles,
  Layers, TrendingUp, BookOpen, GraduationCap, Check, Bot,
} from 'lucide-react';
import { fetchCareers, fetchCareerMeta, fetchBackup } from '../../services/careerService';
import { aiApi, careerApi } from '../../services/api';
import useAiAction from '../../hooks/useAiAction';
import AiGuidancePanel from '../../components/ai/AiGuidancePanel';
import { selectProfile } from '../../store/appSlice';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function CareerSwitch() {
  useDocumentTitle('Career Switch | Avenza');
  const profile = useSelector(selectProfile);
  const [mode, setMode] = useState('career');
  const [careers, setCareers] = useState([]);
  const [skillOptions, setSkillOptions] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState(() => profile?.skills ?? []);
  const [currentSlug, setCurrentSlug] = useState('');
  const [targetSlug, setTargetSlug] = useState('');
  const [result, setResult] = useState(null);
  const [backup, setBackup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const aiSwitch = useAiAction(aiApi.switchGuidance);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchCareers({ page: 1, limit: 60, sort: 'title' }, controller.signal),
      fetchCareerMeta(),
    ])
      .then(([data, metaData]) => {
        const list = data?.items ?? [];
        setCareers(list);
        if (list.length >= 2) {
          setCurrentSlug(list[0].slug);
          setTargetSlug(list[1].slug);
        }
        const skills = (metaData?.skills ?? []).map((item) => item.name ?? item);
        setSkillOptions(skills);
        setSelectedSkills((prev) => (prev.length ? prev : skills.slice(0, 4)));
      })
      .catch((loadError) => {
        if (loadError.name !== 'AbortError') setError(loadError.message || 'Careers could not be loaded.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const toggleSkill = (name) => {
    setSelectedSkills((current) => (
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name]
    ));
  };

  const analyze = async () => {
    if (mode === 'career') {
      if (!currentSlug || !targetSlug || currentSlug === targetSlug) {
        setError('Choose two different careers to compare the transition.');
        return;
      }
    } else if (!selectedSkills.length || !targetSlug) {
      setError('Select at least one skill and a target career.');
      return;
    }

    setError('');
    setAnalyzing(true);
    setResult(null);
    setBackup(null);
    aiSwitch.reset();
    try {
      if (mode === 'career') {
        const [transition, backupData] = await Promise.all([
          careerApi.switch({ currentSlug, targetSlug }),
          fetchBackup(currentSlug, 4).catch(() => null),
        ]);
        setResult(transition);
        setBackup(backupData);
      } else {
        const transition = await careerApi.switch({
          currentSkills: selectedSkills,
          targetSlug,
        });
        setResult(transition);
        setBackup(transition.backupCareers?.length
          ? { career: { title: 'your selected skills' }, items: transition.backupCareers }
          : null);
      }
    } catch (analyzeError) {
      setError(analyzeError.message || 'The career switch analysis could not be generated.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card dash-page-header-row">
        <div>
          <span className="section-kicker">Career Switching</span>
          <h1 className="dash-welcome-title">Plan your pivot</h1>
          <p className="dash-welcome-sub">
            Compare a current career or your skill set against any target career to see transferable skills, missing
            core skills, the target learning roadmap, and backup pathways.
          </p>
        </div>
        <Link to="/careers" className="btn btn-secondary btn-sm">
          <Layers size={14} />
          <span>Explore careers</span>
        </Link>
      </div>

      <div className="switch-mode-tabs" role="tablist" aria-label="Switch comparison mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'career'}
          className={`switch-mode-tab ${mode === 'career' ? 'active' : ''}`}
          onClick={() => { setMode('career'); setError(''); setResult(null); setBackup(null); }}
        >
          By current career
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'skills'}
          className={`switch-mode-tab ${mode === 'skills' ? 'active' : ''}`}
          onClick={() => { setMode('skills'); setError(''); setResult(null); setBackup(null); }}
        >
          By skill set
        </button>
      </div>

      {error && <p className="catalog-error" role="alert">{error}</p>}

      {loading ? (
        <div className="catalog-loading" role="status">
          <Loader2 size={20} className="spinning" />
          <span>Loading career catalogue…</span>
        </div>
      ) : mode === 'career' ? (
        <div className="switch-controls surface-card">
          <label className="budget-field">
            <span>Current career</span>
            <select value={currentSlug} onChange={(event) => setCurrentSlug(event.target.value)}>
              {careers.map((career) => (
                <option key={career.slug} value={career.slug}>{career.title}</option>
              ))}
            </select>
          </label>
          <label className="budget-field">
            <span>Target career</span>
            <select value={targetSlug} onChange={(event) => setTargetSlug(event.target.value)}>
              {careers.map((career) => (
                <option key={career.slug} value={career.slug}>{career.title}</option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-primary" onClick={analyze} disabled={analyzing}>
            {analyzing ? <Loader2 size={15} className="spinning" /> : <ArrowLeftRight size={15} />}
            <span>{analyzing ? 'Analyzing…' : 'Analyze switch'}</span>
          </button>
        </div>
      ) : (
        <div className="budget-panel surface-card">
          <div className="switch-controls" style={{ padding: 0, border: 'none', background: 'none' }}>
            <label className="budget-field">
              <span>Target career</span>
              <select value={targetSlug} onChange={(event) => setTargetSlug(event.target.value)}>
                {careers.map((career) => (
                  <option key={career.slug} value={career.slug}>{career.title}</option>
                ))}
              </select>
            </label>
            <div className="budget-field">
              <span>Selected skills</span>
              <span className="detail-muted">{selectedSkills.length} selected</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={analyze} disabled={analyzing}>
              {analyzing ? <Loader2 size={15} className="spinning" /> : <ArrowLeftRight size={15} />}
              <span>{analyzing ? 'Analyzing…' : 'Analyze skills'}</span>
            </button>
          </div>

          <div>
            <span className="section-subheading">Select skills you currently have</span>
            <div className="profile-chip-grid" style={{ maxHeight: '190px', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {skillOptions.slice(0, 48).map((skill) => {
                const selected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    className={selected ? 'profile-chip profile-chip-selected' : 'profile-chip'}
                    onClick={() => toggleSkill(skill)}
                    aria-pressed={selected}
                  >
                    {selected && <Check size={13} />}
                    <span>{skill}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="switch-result">
          <div className="switch-summary">
            <div className="switch-summary-card surface-card">
              <span className="switch-kind">Transitioning from</span>
              <h3>{result.current.title}</h3>
              <span className="detail-muted">{result.current.category}</span>
            </div>
            <div className="switch-summary-card surface-card">
              <span className="switch-kind">Target career</span>
              <h3>{result.target.title}</h3>
              <span className="detail-muted">
                {result.target.category}
                {result.target.matchScore !== null && result.target.matchScore !== undefined
                  ? ` · ${result.target.matchScore}% match`
                  : ''}
              </span>
              <Link to={`/career/${result.target.slug}`} className="catalog-link">
                Open roadmap <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="switch-skill-grid">
            <section className="switch-skill-panel surface-card">
              <h4><CheckCircle2 size={16} /> Transferable skills</h4>
              {result.transferableSkills.length === 0
                ? <p className="detail-muted">No shared skills were mapped between these careers.</p>
                : <div className="skill-list">{result.transferableSkills.map((skill) => (
                  <span key={skill} className="mini-skill-chip">{skill}</span>
                ))}</div>}
            </section>

            <section className="switch-skill-panel surface-card">
              <h4><AlertTriangle size={16} /> Missing core skills</h4>
              {result.missingSkills.length === 0
                ? <p className="detail-muted">No core skills are missing — this is a natural transition.</p>
                : <div className="skill-list">{result.missingSkills.map((skill) => (
                  <span key={skill} className="mini-skill-chip">{skill}</span>
                ))}</div>}
            </section>

            <section className="switch-skill-panel surface-card">
              <h4><Sparkles size={16} /> Skills you already bring</h4>
              {result.otherSkills.length === 0
                ? <p className="detail-muted">No extra current-career skills were recorded.</p>
                : <div className="skill-list">{result.otherSkills.map((skill) => (
                  <span key={skill} className="mini-skill-chip">{skill}</span>
                ))}</div>}
            </section>
          </div>

          <div className="surface-card" style={{ padding: '1rem 1.2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div>
                <strong>AI Skill-Gap &amp; Transition Coach</strong>
                <p className="detail-muted" style={{ margin: '0.2rem 0 0' }}>
                  Generate structured learning priorities and a transition roadmap grounded in the SQL skills above.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={aiSwitch.loading}
                onClick={() => aiSwitch.run(
                  mode === 'career'
                    ? { currentSlug, targetSlug }
                    : { currentSkills: selectedSkills, targetSlug }
                )}
              >
                {aiSwitch.loading ? <Loader2 size={14} className="spinning" /> : <Bot size={14} />}
                <span>Explain Transition with AI</span>
              </button>
            </div>

            {(aiSwitch.loading || aiSwitch.error || aiSwitch.data) && (
              <AiGuidancePanel
                title="AI Career Switch Plan"
                mode={aiSwitch.data?.mode}
                model={aiSwitch.data?.model}
                notice={aiSwitch.data?.notice}
                disclaimer={aiSwitch.data?.disclaimer}
                loading={aiSwitch.loading}
                loadingText="Building transition priorities from SQL skill mappings…"
                error={aiSwitch.error}
                onRetry={aiSwitch.retry}
                onClose={aiSwitch.reset}
              >
                {aiSwitch.data?.guidance && (
                  <>
                    <p className="ai-guidance-summary">{aiSwitch.data.guidance.transitionSummary}</p>
                    <div className="ai-guidance-cols">
                      <div className="ai-guidance-box">
                        <h4>Transferable Strengths</h4>
                        <ul>
                          {aiSwitch.data.guidance.transferableHighlight.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </div>
                      <div className="ai-guidance-box">
                        <h4>Learning Priorities</h4>
                        <ul>
                          {aiSwitch.data.guidance.learningPriorities.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </div>
                      <div className="ai-guidance-box">
                        <h4>Sequenced Transition Plan</h4>
                        <ul>
                          {aiSwitch.data.guidance.transitionPlan.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </div>
                      <div className="ai-guidance-box">
                        <h4>Alternative Careers</h4>
                        <ul>
                          {aiSwitch.data.guidance.alternativeCareers.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </div>
                    </div>
                  </>
                )}
              </AiGuidancePanel>
            )}
          </div>

          <section className="switch-skill-panel surface-card">
            <h4><GraduationCap size={16} /> Target requirements</h4>
            <p className="detail-outlook"><strong>Eligibility:</strong> {result.target.eligibility}</p>
            <p className="detail-outlook"><strong>Qualifications:</strong> {result.target.qualifications}</p>
            <div className="switch-skill-grid">
              <div>
                <span className="section-subheading">Entrance exams</span>
                <div className="skill-list">
                  {result.target.exams.length === 0
                    ? <span className="detail-muted">No exam mapped.</span>
                    : result.target.exams.map((exam) => (
                      <span key={exam.exam_id ?? exam.name} className="catalog-meta-pill">{exam.name}</span>
                    ))}
                </div>
              </div>
              <div>
                <span className="section-subheading">Courses</span>
                <div className="skill-list">
                  {result.target.courses.length === 0
                    ? <span className="detail-muted">No course mapped.</span>
                    : result.target.courses.map((course) => (
                      <span key={course.course_id ?? course.name} className="catalog-meta-pill">{course.name}</span>
                    ))}
                </div>
              </div>
              <div>
                <span className="section-subheading">Sample salary</span>
                <span className="catalog-meta-pill emerald">
                  <TrendingUp size={12} /> {result.target.salary}
                </span>
              </div>
            </div>
          </section>

          {result.target.roadmap?.steps?.length > 0 && (
            <section className="switch-skill-panel surface-card">
              <h4><BookOpen size={16} /> Transition roadmap · {result.target.roadmap.title}</h4>
              <div className="roadmap-step-list">
                {result.target.roadmap.steps.slice(0, 6).map((step, index) => (
                  <div key={step.id ?? index} className="roadmap-check-row">
                    <span className="tree-node-badge">{String(index + 1).padStart(2, '0')}</span>
                    <span className="roadmap-check-copy">
                      <strong>{step.title}</strong>
                      <small>{step.description}</small>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {backup?.items?.length > 0 && (
            <section className="switch-skill-panel surface-card">
              <h4><Layers size={16} /> Backup pathways from {backup.career.title}</h4>
              <p className="detail-outlook">Careers that share the most required skills with your current role.</p>
              <div className="catalog-grid">
                {backup.items.map((career) => (
                  <Link key={career.slug} to={`/career/${career.slug}`} className="budget-plan-card">
                    <div className="budget-plan-head">
                      <strong>{career.title}</strong>
                      <span className="catalog-meta-pill">{career.category}</span>
                    </div>
                    <span className="detail-muted">
                      {career.sharedSkillCount} shared skill{career.sharedSkillCount === 1 ? '' : 's'} · {career.salary}
                    </span>
                    <span className="catalog-link">Open pathway <ArrowRight size={13} /></span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </motion.div>
  );
}
