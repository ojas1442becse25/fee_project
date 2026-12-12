import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  Bookmark,
  Compass,
  GraduationCap,
  Rocket,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { selectAssessmentComplete, selectProfile, selectUser } from '../../store/appSlice';
import useSavedCareers from '../../hooks/useSavedCareers';
import { getRecommendations } from '../../services/recommendationService';
import MatchScore from '../../components/ui/MatchScore';
import CareerInsight from '../../components/ui/CareerInsight';

export default function DashboardHome() {
  const user = useSelector(selectUser);
  const profile = useSelector(selectProfile);
  const completed = useSelector(selectAssessmentComplete);
  const { savedCareers } = useSavedCareers();

  const topMatch = useMemo(
    () => (completed && profile ? getRecommendations(profile, 1)[0] : null),
    [completed, profile]
  );

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Welcome Banner */}
      <div className="dash-welcome surface-card">
        <div className="dash-welcome-copy">
          <span className="eyebrow-pill">
            <Sparkles size={12} />
            <span>Personal Workspace</span>
          </span>
          <h1 className="dash-welcome-title">Welcome back, {firstName}</h1>
          <p className="dash-welcome-sub">
            Review your career match readiness, explore bookmarked roadmaps, and keep your academic profile up to date.
          </p>
        </div>

        <div className="dash-actions">
          <Link to="/career-discovery" className="btn btn-primary">
            <Rocket size={17} />
            <span>{completed ? 'Update Assessment' : 'Take Assessment'}</span>
          </Link>
          <Link to="/dashboard/profile" className="btn btn-secondary">
            <span>Edit Profile</span>
          </Link>
        </div>
      </div>

      {/* Real User-Driven Telemetry Cards */}
      <div className="dash-stats">
        <div className="dash-stat-card surface-card">
          <span className="dash-stat-icon">
            <Bookmark size={18} />
          </span>
          <span className="dash-stat-number">{savedCareers.length}</span>
          <span className="dash-stat-label">Saved Careers</span>
        </div>

        <div className="dash-stat-card surface-card">
          <span className="dash-stat-icon">
            <UserCheck size={18} />
          </span>
          <span className="dash-stat-number">{completed ? 'Ready' : 'Pending'}</span>
          <span className="dash-stat-label">Assessment Status</span>
        </div>

        <div className="dash-stat-card surface-card">
          <span className="dash-stat-icon">
            <GraduationCap size={18} />
          </span>
          <span className="dash-stat-number">{profile?.stream || '—'}</span>
          <span className="dash-stat-label">Academic Stream</span>
        </div>

        <div className="dash-stat-card surface-card">
          <span className="dash-stat-icon">
            <TrendingUp size={18} />
          </span>
          <span className="dash-stat-number">
            {topMatch ? `${topMatch.matchScore}%` : '—'}
          </span>
          <span className="dash-stat-label">Top Match Score</span>
        </div>
      </div>

      {/* Primary Career Journey Spotlight */}
      <section className="journey surface-card" aria-label="Career journey overview">
        <div className="journey-head">
          <div>
            <span className="pane-tag">Recommendation Spotlight</span>
            <h2 className="journey-title">
              {topMatch ? topMatch.title : 'Complete Your Assessment'}
            </h2>
          </div>
          {topMatch && (
            <span className="journey-category-pill">{topMatch.category}</span>
          )}
        </div>

        {topMatch ? (
          <div className="journey-body">
            <div className="journey-match">
              <div className="journey-spotlight-row">
                <MatchScore score={topMatch.matchScore} size={82} />
                <div className="journey-spotlight-copy">
                  <p className="journey-reason">{topMatch.personalReason}</p>
                  <div className="journey-actions">
                    <Link to="/career-recommendations" className="btn btn-primary btn-sm">
                      <span>View All Results</span>
                      <ArrowRight size={15} />
                    </Link>
                    <Link to={`/career/${topMatch.slug}`} className="btn btn-secondary btn-sm">
                      <span>Open {topMatch.title} Roadmap</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="journey-stats">
              <div className="journey-stat">
                <span className="journey-stat-label">Sample Range</span>
                <span className="journey-stat-value">{topMatch.salary}</span>
              </div>
              <div className="journey-stat">
                <span className="journey-stat-label">Growth Outlook</span>
                <span className="journey-stat-value">{topMatch.growth}</span>
              </div>
              <div className="journey-stat">
                <span className="journey-stat-label">Academic Marks</span>
                <span className="journey-stat-value">{profile?.marks ?? '—'}%</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="journey-empty">
            <Compass size={32} className="journey-empty-icon" />
            <h3>No completed assessment yet</h3>
            <p>
              Answer six quick questions about your studies, interests, and strengths to unlock personalized match percentages and roadmaps.
            </p>
            <Link to="/career-discovery" className="btn btn-primary">
              <span>Start Career Discovery</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </section>

      {/* Bottom Split: Saved Shortlist + Daily Career Inspiration */}
      <div className="dash-bottom-grid">
        <section className="dash-shortlist surface-card" aria-label="Saved careers preview">
          <div className="shortlist-head">
            <div>
              <span className="pane-tag">Shortlist</span>
              <h3>Saved Careers ({savedCareers.length})</h3>
            </div>
            <Link to="/dashboard/saved-careers" className="shortlist-all-link">
              <span>Manage all</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {savedCareers.length === 0 ? (
            <div className="shortlist-empty">
              <p>You haven&apos;t saved any career roadmaps yet.</p>
              <Link to="/career-recommendations" className="btn btn-secondary btn-sm">
                <span>Browse Recommendations</span>
              </Link>
            </div>
          ) : (
            <div className="shortlist-items">
              {savedCareers.slice(0, 3).map((career) => (
                <Link
                  key={career.id}
                  to={`/career/${career.slug}`}
                  className="shortlist-item-row"
                >
                  <div>
                    <strong>{career.title}</strong>
                    <small>
                      {career.category} · {career.salary}
                    </small>
                  </div>
                  <div className="shortlist-item-right">
                    {career.matchScore !== undefined && (
                      <span className="shortlist-score">{career.matchScore}%</span>
                    )}
                    <ArrowRight size={15} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <CareerInsight />
      </div>
    </motion.div>
  );
}
