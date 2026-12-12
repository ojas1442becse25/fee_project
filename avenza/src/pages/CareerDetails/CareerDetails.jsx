import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Check,
  Compass,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getCareerBySlug } from '../../services/careerService';
import { getCareerMatch } from '../../services/recommendationService';
import { selectAssessmentComplete } from '../../store/appSlice';
import { selectResultsProfile } from '../../store/selectResultsProfile';
import useSavedCareers from '../../hooks/useSavedCareers';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import SkillTag from '../../components/ui/SkillTag';
import MatchScore from '../../components/ui/MatchScore';
import NotFound from '../NotFound/NotFound';
import Footer from '../../components/home/Footer';
import './CareerDetails.css';

const CareerDetails = () => {
  const { careerSlug } = useParams();
  const career = getCareerBySlug(careerSlug);

  const { isSaved, toggleSave } = useSavedCareers();
  const submittedProfile = useSelector(selectResultsProfile);
  const completed = useSelector(selectAssessmentComplete);

  const personalMatch = useMemo(
    () => (submittedProfile && career ? getCareerMatch(submittedProfile, career.id) : null),
    [submittedProfile, career]
  );

  useDocumentTitle(
    career ? `${career.title} | Avenza` : 'Career not found | Avenza'
  );

  if (!career) {
    return <NotFound message={`No career found for "${careerSlug}".`} />;
  }

  const saved = isSaved(career.id);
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
          <Link to="/career-discovery" className="back-link">
            <ArrowLeft size={16} />
            <span>Back to Career Discovery</span>
          </Link>
          <Link to="/career-recommendations" className="back-link">
            <span>View Recommendations</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Hero Overview Card */}
        <header className="detail-header surface-card">
          <div className="detail-header-top">
            <div className="detail-title-block">
              <span className="detail-category">{career.category}</span>
              <h1 className="detail-title">{career.title}</h1>
            </div>
            <button
              type="button"
              className={`btn btn-secondary ${saved ? 'saved' : ''}`}
              onClick={() => toggleSave(personalMatch || career)}
              aria-pressed={saved}
            >
              {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
              <span>{saved ? 'Saved to Dashboard' : 'Save Career'}</span>
            </button>
          </div>

          <p className="detail-description">{career.description}</p>

          <div className="detail-metrics">
            <div className="detail-metric">
              <span className="metric-icon-box">
                <Wallet size={18} />
              </span>
              <div>
                <span className="detail-metric-label">Sample Salary Range</span>
                <span className="detail-metric-value">{career.salary}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box">
                <TrendingUp size={18} />
              </span>
              <div>
                <span className="detail-metric-label">Growth Outlook</span>
                <span className="detail-metric-value">{career.growth}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box">
                <BarChart3 size={18} />
              </span>
              <div>
                <span className="detail-metric-label">Difficulty</span>
                <span className="detail-metric-value">{career.difficulty}</span>
              </div>
            </div>
            <div className="detail-metric">
              <span className="metric-icon-box">
                <Award size={18} />
              </span>
              <div>
                <span className="detail-metric-label">Benchmark Marks</span>
                <span className="detail-metric-value">{career.minimumMarks}%+</span>
              </div>
            </div>
          </div>
        </header>

        {/* Personalized Compatibility Panel */}
        {personalMatch && (
          <section className="detail-personal surface-card" aria-label="Your compatibility breakdown">
            <div className="personal-top-row">
              <div className="personal-score-box">
                <MatchScore score={personalMatch.matchScore} size={86} />
                <span className="personal-score-label">
                  {completed ? 'Your Match' : 'Sample Match'}
                </span>
              </div>
              <div className="personal-text">
                <span className="eyebrow-pill">Compatibility Insights</span>
                <p className="personal-reason-detail">{personalMatch.personalReason}</p>
                <ul className="personal-tags">
                  {personalMatch.matchReasons.map((reason) => (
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
                      <code>
                        {pts}/{max}
                      </code>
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

        {/* Skills + Streams Split */}
        <div className="detail-split-grid">
          <section className="detail-section surface-card">
            <h2 className="section-heading">Required Skills</h2>
            <div className="skills-tag-list">
              {career.requiredSkills.map((skill) => (
                <SkillTag key={skill}>{skill}</SkillTag>
              ))}
            </div>
          </section>

          <section className="detail-section surface-card">
            <h2 className="section-heading">Recommended Streams</h2>
            <div className="stream-tags">
              {career.recommendedStreams.map((stream) => (
                <SkillTag key={stream} variant="stream">
                  {stream}
                </SkillTag>
              ))}
            </div>
          </section>
        </div>

        {/* Future Outlook */}
        <section className="detail-section surface-card">
          <h2 className="section-heading">
            <Compass size={18} className="heading-icon" />
            <span>Future Outlook</span>
          </h2>
          <p className="detail-outlook">{career.futureOutlook}</p>
        </section>

        {/* Roadmap Timeline */}
        <section className="detail-section surface-card">
          <div className="roadmap-section-head">
            <div>
              <span className="pane-tag">Milestone Progression</span>
              <h2 className="section-heading">
                <GraduationCap size={20} className="heading-icon" />
                <span>{career.title} Learning Roadmap</span>
              </h2>
            </div>
            <span className="roadmap-stage-count">{career.roadmap.length} Stages</span>
          </div>

          <div className="roadmap">
            {career.roadmap.map((step, index) => (
              <motion.div
                key={step.stage}
                className="roadmap-step"
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08, duration: 0.35 }}
              >
                <div className="roadmap-marker">
                  <span className="roadmap-index">{String(index + 1).padStart(2, '0')}</span>
                  {index < career.roadmap.length - 1 && <span className="roadmap-rail" aria-hidden="true" />}
                </div>
                <div className="roadmap-content">
                  <div className="roadmap-head">
                    <span className="roadmap-stage">{step.stage}</span>
                    <span className="roadmap-duration">{step.duration}</span>
                  </div>
                  <p className="roadmap-detail">{step.detail}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="detail-cta surface-card">
          <div className="detail-cta-copy">
            <Sparkles size={20} />
            <div>
              <strong>Want to measure your personal fit for {career.title}?</strong>
              <p>Complete the 6-step assessment to see how your background scores against all 14 paths.</p>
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
