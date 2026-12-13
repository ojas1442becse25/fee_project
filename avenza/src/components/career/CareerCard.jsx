import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  GitCompare,
  Sparkles,
  TrendingUp,
  Wallet,
  Bot,
} from 'lucide-react';
import MatchScore from '../ui/MatchScore';
import SkillTag from '../ui/SkillTag';
import AiGuidancePanel from '../ai/AiGuidancePanel';
import useAiAction from '../../hooks/useAiAction';
import { aiApi } from '../../services/api';

export default function CareerCard({
  career,
  rank,
  isSaved,
  onToggleSave,
  isCompared = false,
  onToggleCompare,
  profileContext = null,
}) {
  const [expanded, setExpanded] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const explainAi = useAiAction(aiApi.explainMatch);
  const SaveIcon = isSaved ? BookmarkCheck : Bookmark;
  const hasMatch = Number.isFinite(Number(career.matchScore));
  const isTop = hasMatch && rank === 1;
  const streams = career.recommendedStreams ?? career.streams ?? [];
  const outlook = career.futureOutlook || career.description || 'Illustrative career profile.';

  const factorBars = career.matchDetails
    ? [
        ['Stream', career.matchDetails.stream, 25],
        ['Interests', career.matchDetails.interests, 25],
        ['Skills', career.matchDetails.skills, 25],
        ['Goal & Prefs', career.matchDetails.goal, 15],
        ['Marks', career.matchDetails.marks, 10],
      ]
    : [];

  return (
    <article className={`career-card-pro surface-card ${isTop ? 'top-match-pro' : ''}`}>
      <div className="card-top-bar">
        <div className="card-badges-left">
          <span className={isTop ? 'top-match-badge' : 'rank-badge'}>
            {isTop && <Sparkles size={12} />}
            <span>
              {hasMatch ? (isTop ? `#${rank} Best Match` : `#${rank} Match`) : 'Illustrative Profile'}
            </span>
          </span>
          <span className="career-id-tag">{career.category}</span>
        </div>

        {onToggleCompare && (
          <button
            type="button"
            className={`compare-toggle-btn ${isCompared ? 'active' : ''}`}
            aria-pressed={isCompared}
            onClick={onToggleCompare}
          >
            <GitCompare size={14} />
            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
        )}
      </div>

      <div className="card-header-pro">
        <div className="title-section">
          <h2 className="career-title-pro">{career.title}</h2>
          <p className="career-card-desc">{career.description}</p>
        </div>

        {hasMatch && (
          <div className="match-section">
            <MatchScore score={career.matchScore} size={82} />
            <span className="match-label-pro">Compatibility</span>
          </div>
        )}
      </div>

      {/* Why This Matches You + Real 5-Factor Breakdown */}
      {hasMatch && career.personalReason && (
        <div className="why-match-section-new">
          <div className="section-heading-new">
            <Sparkles size={14} />
            <span>Why This Matches You</span>
          </div>
          <p className="personal-reason">{career.personalReason}</p>

          {factorBars.length > 0 && (
            <div className="card-factor-grid">
              {factorBars.map(([label, pts, max]) => (
                <div key={label} className="card-factor-item">
                  <div className="card-factor-head">
                    <span>{label}</span>
                    <span>
                      {pts}/{max}
                    </span>
                  </div>
                  <div className="card-factor-track">
                    <div
                      className="card-factor-fill"
                      style={{ width: `${Math.round((pts / max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Key Metrics */}
      <div className="metrics-row-pro">
        <div className="metric-col">
          <div className="metric-header-with-icon">
            <Wallet size={14} className="metric-icon" />
            <span className="metric-heading">Sample Salary</span>
          </div>
          <span className="metric-data">{career.salary}</span>
        </div>

        <div className="metric-col">
          <div className="metric-header-with-icon">
            <TrendingUp size={14} className="metric-icon" />
            <span className="metric-heading">Growth Outlook</span>
          </div>
          <span className="metric-data">{career.growth}</span>
        </div>

        <div className="metric-col">
          <div className="metric-header-with-icon">
            <BarChart3 size={14} className="metric-icon" />
            <span className="metric-heading">Difficulty</span>
          </div>
          <span className="metric-data">{career.difficulty}</span>
        </div>
      </div>

      {/* Required Skills */}
      <div className="info-section">
        <div className="section-heading">Core Required Skills</div>
        <div className="skills-tag-list">
          {career.requiredSkills.map((skill) => (
            <SkillTag key={skill}>{skill}</SkillTag>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="card-actions">
        <Link to={`/career/${career.slug}`} className="btn btn-primary">
          <span>View Career Details &amp; Roadmap</span>
          <ArrowRight size={16} />
        </Link>
        <button
          type="button"
          className={`btn btn-secondary ${isSaved ? 'saved' : ''}`}
          aria-pressed={isSaved}
          onClick={() => onToggleSave(career)}
        >
          <SaveIcon size={16} />
          <span>{isSaved ? 'Saved to Dashboard' : 'Save Career'}</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          aria-expanded={showExplain}
          onClick={() => {
            if (showExplain && explainAi.data) {
              setShowExplain(false);
              return;
            }
            setShowExplain(true);
            if (!explainAi.data && !explainAi.loading) {
              explainAi.run({ careerSlug: career.slug, profile: profileContext });
            }
          }}
        >
          <Bot size={16} />
          <span>{showExplain ? 'Hide Match Explanation' : 'Explain My Match'}</span>
        </button>
      </div>

      {showExplain && (
        <AiGuidancePanel
          title={`Match Explanation · ${career.title}`}
          mode={explainAi.data?.mode}
          model={explainAi.data?.model}
          notice={explainAi.data?.notice}
          disclaimer={explainAi.data?.disclaimer}
          loading={explainAi.loading}
          loadingText="Explaining match factors with AVENZA AI…"
          error={explainAi.error}
          onRetry={explainAi.retry}
          onClose={() => setShowExplain(false)}
        >
          {explainAi.data?.explanation && (
            <>
              <p className="ai-guidance-summary">
                {explainAi.data.matchScore !== null && explainAi.data.matchScore !== undefined
                  ? `Deterministic compatibility stays ${explainAi.data.matchScore}/100. `
                  : ''}
                {explainAi.data.explanation.summary}
              </p>
              <div className="ai-guidance-cols">
                <div className="ai-guidance-box">
                  <h4>Why It Matches</h4>
                  <ul>
                    {explainAi.data.explanation.whyItMatches.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
                <div className="ai-guidance-box">
                  <h4>Assessment Factors</h4>
                  <ul>
                    {explainAi.data.explanation.contributingFactors.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
                <div className="ai-guidance-box">
                  <h4>Existing Strengths</h4>
                  <ul>
                    {explainAi.data.explanation.existingStrengths.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
                <div className="ai-guidance-box">
                  <h4>Missing Skills &amp; Next Steps</h4>
                  <ul>
                    {explainAi.data.explanation.missingSkills.map((item) => <li key={`gap-${item}`}>Skill gap: {item}</li>)}
                    {explainAi.data.explanation.recommendedNextSteps.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              </div>
            </>
          )}
        </AiGuidancePanel>
      )}

      {/* Expandable Details */}
      <button
        type="button"
        className="expand-button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <span>{expanded ? 'Hide Extra Details' : 'View Future Outlook & Stream Fit'}</span>
        <ChevronDown size={15} className={expanded ? 'expand-chevron rotated' : 'expand-chevron'} />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            className="expanded-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="expanded-grid">
              <div>
                <span className="section-heading">Career Overview</span>
                <p className="outlook-text">{outlook}</p>
              </div>
              <div>
                <span className="section-heading">Recommended Streams (Min {career.minimumMarks}%)</span>
                <div className="stream-tags">
                  {streams.map((stream) => (
                    <SkillTag key={stream} variant="stream">
                      {stream}
                    </SkillTag>
                  ))}
                </div>
              </div>
            </div>

            {career.matchReasons?.length > 0 && (
              <ul className="match-criteria">
                {career.matchReasons.map((reason) => (
                  <li key={reason} className="criteria-item">
                    <Check size={14} className="criteria-check" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
