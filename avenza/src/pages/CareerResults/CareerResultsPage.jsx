import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, Compass, RotateCcw, Sparkles } from 'lucide-react';
import CareerResults from '../../components/career/CareerResults';
import AiGuidancePanel from '../../components/ai/AiGuidancePanel';
import useAiAction from '../../hooks/useAiAction';
import { aiApi } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { useDispatch, useSelector } from 'react-redux';
import { draftChanged, loadSampleResults } from '../../store/appSlice';
import { selectResultsPayload, selectResultsProfile } from '../../store/selectResultsProfile';
import Button from '../../components/ui/Button';
import Footer from '../../components/home/Footer';
import './CareerResults.css';

const CareerResultsPage = () => {
  useDocumentTitle('Career Recommendations | Avenza');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const profile = useSelector(selectResultsProfile);
  const payload = useSelector(selectResultsPayload);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loadingSample, setLoadingSample] = useState(false);
  const [error, setError] = useState('');
  const aiInsights = useAiAction(aiApi.recommendationInsights);
  const [showInsights, setShowInsights] = useState(false);

  const results = useMemo(() => payload?.results ?? [], [payload]);
  const isSample = Boolean(payload?.sample);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(results.map((career) => career.category)));
    return ['All', ...unique];
  }, [results]);

  const filteredResults = useMemo(
    () => (categoryFilter === 'All'
      ? results
      : results.filter((career) => career.category === categoryFilter)),
    [results, categoryFilter]
  );

  const handleRestart = () => {
    dispatch(draftChanged(null));
    navigate('/career-discovery');
  };

  const handleLoadDemo = async () => {
    setLoadingSample(true);
    setError('');
    try {
      await dispatch(loadSampleResults());
    } catch (sampleError) {
      setError(sampleError.message || 'Sample results could not be loaded.');
    } finally {
      setLoadingSample(false);
    }
  };

  if (!profile || !results.length) {
    return (
      <div className="career-results-page page-backdrop">
        <div className="page-grid-overlay" aria-hidden="true" />
        <div className="container-narrow results-empty-wrap">
          <motion.div
            className="empty-recommendations-card surface-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="empty-rec-icon">
              <Compass size={32} />
            </div>
            <span className="section-kicker">Assessment Ready</span>
            <h1>No Career Matches Yet</h1>
            <p>
              Complete the six-step assessment about your academic background, interests, and strengths—or preview a
              sample student profile instantly.
            </p>
            {error && <p className="assessment-submit-error" role="alert">{error}</p>}
            <div className="empty-rec-actions">
              <Link to="/career-discovery" className="btn btn-primary btn-lg">
                <span>Take Career Assessment</span>
                <ArrowRight size={17} />
              </Link>
              <Button
                variant="secondary"
                size="lg"
                onClick={handleLoadDemo}
                disabled={loadingSample}
                icon={Sparkles}
              >
                {loadingSample ? 'Loading sample…' : 'Preview sample results'}
              </Button>
            </div>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="career-results-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container results-shell">
        <motion.div
          className="results-top-banner surface-card"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="results-profile-context">
            <span className="profile-status-pill">
              {isSample
                ? 'Sample Profile'
                : payload?.scope === 'guest'
                  ? 'Guest Preview'
                  : payload?.historical
                    ? 'Stored Snapshot'
                    : 'Your Assessment'}
            </span>
            <div>
              <strong className="results-top-name">{profile.name || 'Student Profile'}</strong>
              <span className="results-top-meta">
                {profile.stream} · {profile.marks}% marks · Goal: {profile.careerGoal || 'Open'}
                {payload?.historical ? ' · Frozen historical scores (open any career card for live profile fit)' : ''}
              </span>
            </div>
          </div>

          <div className="results-banner-actions" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              size="sm"
              icon={Bot}
              onClick={() => {
                setShowInsights(true);
                aiInsights.run(
                  payload?.assessmentId && !payload?.preview
                    ? { assessmentId: payload.assessmentId }
                    : { careerSlugs: results.slice(0, 6).map((c) => c.slug), profile }
                );
              }}
              disabled={aiInsights.loading}
            >
              {aiInsights.loading ? 'Analyzing…' : 'AI Career Insights'}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleRestart} icon={RotateCcw}>
              Retake Assessment
            </Button>
          </div>
        </motion.div>

        {showInsights && (
          <AiGuidancePanel
            title="AI-Assisted Recommendation Guidance (Deterministic Scores Preserved)"
            mode={aiInsights.data?.mode}
            model={aiInsights.data?.model}
            notice={aiInsights.data?.notice}
            disclaimer={aiInsights.data?.disclaimer}
            loading={aiInsights.loading}
            loadingText="Synthesizing strengths, pathways, challenges, and next steps…"
            error={aiInsights.error}
            onRetry={aiInsights.retry}
            onClose={() => setShowInsights(false)}
          >
            {aiInsights.data?.insights && (
              <>
                <p className="ai-guidance-summary">{aiInsights.data.insights.summary}</p>
                <div className="ai-guidance-cols">
                  <div className="ai-guidance-box">
                    <h4>Highlighted Strengths</h4>
                    <ul>
                      {aiInsights.data.insights.highlightedStrengths.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                  <div className="ai-guidance-box">
                    <h4>Potential Challenges</h4>
                    <ul>
                      {aiInsights.data.insights.potentialChallenges.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                  <div className="ai-guidance-box">
                    <h4>Skills to Improve</h4>
                    <ul>
                      {aiInsights.data.insights.skillsToImprove.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                  <div className="ai-guidance-box">
                    <h4>Suggested Pathways &amp; Alternatives</h4>
                    <ul>
                      {aiInsights.data.insights.suggestedPathways.map((item) => <li key={item}>{item}</li>)}
                      {aiInsights.data.insights.alternativeCareers.map((item) => <li key={`alt-${item}`}>Alt: {item}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="ai-guidance-box">
                  <h4>Practical Next Steps</h4>
                  <ul>
                    {aiInsights.data.insights.nextSteps.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              </>
            )}
          </AiGuidancePanel>
        )}

        {payload?.scope === 'guest' && !isSample && (
          <div className="guest-preview-note surface-card">
            <Sparkles size={16} />
            <span>
              This is a guest preview held in memory. <Link to="/login">Sign in</Link> to store the assessment and
              unlock roadmap progress.
            </span>
          </div>
        )}

        {categories.length > 2 && (
          <div className="results-filter-bar" role="group" aria-label="Filter matches by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`results-filter-pill ${categoryFilter === cat ? 'active' : ''}`}
                aria-pressed={categoryFilter === cat}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <CareerResults
          results={filteredResults}
          allResults={results}
          profile={payload?.scope === 'guest' ? profile : null}
          isSample={isSample}
          onRestart={handleRestart}
        />
      </div>

      <Footer />
    </div>
  );
};

export default CareerResultsPage;
