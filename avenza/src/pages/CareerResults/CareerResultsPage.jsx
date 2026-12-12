import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, RotateCcw, Sparkles } from 'lucide-react';
import CareerResults from '../../components/career/CareerResults';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getRecommendations } from '../../services/recommendationService';
import { useDispatch, useSelector } from 'react-redux';
import { demoLoaded, draftChanged, selectAssessmentComplete } from '../../store/appSlice';
import { selectResultsProfile } from '../../store/selectResultsProfile';
import Button from '../../components/ui/Button';
import Footer from '../../components/home/Footer';
import './CareerResults.css';

const CareerResultsPage = () => {
  useDocumentTitle('Career Recommendations | Avenza');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const profile = useSelector(selectResultsProfile);
  const isSample = !useSelector(selectAssessmentComplete);

  const [categoryFilter, setCategoryFilter] = useState('All');

  const results = useMemo(
    () => (profile ? getRecommendations(profile, 6) : []),
    [profile]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(results.map((c) => c.category)));
    return ['All', ...unique];
  }, [results]);

  const filteredResults = useMemo(
    () =>
      categoryFilter === 'All'
        ? results
        : results.filter((c) => c.category === categoryFilter),
    [results, categoryFilter]
  );

  const handleRestart = () => {
    dispatch(draftChanged(null));
    navigate('/career-discovery');
  };

  const handleLoadDemo = () => {
    dispatch(demoLoaded());
  };

  if (!profile) {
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
            <span className="eyebrow-pill">No Profile Scored Yet</span>
            <h1>No Career Matches Yet</h1>
            <p>
              Complete the six-step assessment about your academic background, interests, and strengths—or preview a sample student profile instantly.
            </p>
            <div className="empty-rec-actions">
              <Link to="/career-discovery" className="btn btn-primary btn-lg">
                <span>Take Career Assessment</span>
                <ArrowRight size={17} />
              </Link>
              <Button variant="secondary" size="lg" onClick={handleLoadDemo} icon={Sparkles}>
                Preview sample results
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
              {isSample ? 'Sample Profile' : 'Your Assessment'}
            </span>
            <div>
              <strong className="results-top-name">
                {profile.name || 'Student Profile'}
              </strong>
              <span className="results-top-meta">
                {profile.stream} · {profile.marks}% marks · Goal: {profile.careerGoal || 'Open'}
              </span>
            </div>
          </div>

          <div className="results-banner-actions">
            <Button variant="secondary" size="sm" onClick={handleRestart} icon={RotateCcw}>
              Retake Assessment
            </Button>
          </div>
        </motion.div>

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
          isSample={isSample}
          onRestart={handleRestart}
        />
      </div>

      <Footer />
    </div>
  );
};

export default CareerResultsPage;
