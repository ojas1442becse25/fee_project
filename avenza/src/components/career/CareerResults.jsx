import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, GitCompare, RotateCcw, X } from 'lucide-react';
import CareerCard from './CareerCard';
import Button from '../ui/Button';
import useSavedCareers from '../../hooks/useSavedCareers';

const CareerResults = ({ results, allResults = results, profile = null, isSample, onRestart }) => {
  const { isSaved, toggleSave } = useSavedCareers();
  const [compareIds, setCompareIds] = useState([]);

  const toggleCompare = (careerId) => {
    setCompareIds((prev) => {
      if (prev.includes(careerId)) {
        return prev.filter((id) => id !== careerId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), careerId];
      }
      return [...prev, careerId];
    });
  };

  const comparedCareers = allResults.filter((c) => compareIds.includes(c.id));

  return (
    <motion.div
      className="results-container-pro"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="results-header-pro">
        <div>
          <span className="section-kicker">Ranked Recommendations</span>
          <h1>Top Career Matches</h1>
          <p>
            {isSample
              ? 'Calculated using our sample profile. '
              : 'Calculated from your assessment answers. '}
            Select up to 3 careers with &ldquo;Compare&rdquo; to evaluate them side by side.
          </p>
        </div>
      </div>

      <div className="results-grid">
        {results.map((career, index) => (
          <CareerCard
            key={career.id}
            career={career}
            rank={index + 1}
            isSaved={isSaved(career.id)}
            onToggleSave={toggleSave}
            isCompared={compareIds.includes(career.id)}
            onToggleCompare={() => toggleCompare(career.id)}
            profileContext={profile}
          />
        ))}
      </div>

      {/* Side-by-Side Career Comparison Panel */}
      {comparedCareers.length > 0 && (
        <section className="compare-panel surface-card" aria-label="Career comparison">
          <div className="compare-panel-head">
            <div className="compare-title-group">
              <GitCompare size={18} />
              <div>
                <h2>Side-by-Side Comparison ({comparedCareers.length}/3)</h2>
                <p>
                  {comparedCareers.length < 2
                    ? 'Select at least one more career above to compare side by side.'
                    : 'Comparing match score, compensation benchmarks, growth, and skill prerequisites.'}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {comparedCareers.length >= 2 && (
                <Link
                  to={`/careers/compare?slugs=${comparedCareers.map((c) => c.slug).join(',')}`}
                  className="btn btn-primary btn-sm"
                >
                  <span>Full Matrix &amp; AI Summary</span>
                  <ArrowRight size={14} />
                </Link>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCompareIds([])}
              >
                <X size={15} />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  {comparedCareers.map((c) => (
                    <th key={c.id}>
                      <span className="compare-th-cat">{c.category}</span>
                      <strong>{c.title}</strong>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Match Score</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id} className="compare-score-cell">
                      {c.matchScore}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Sample Salary</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.salary}</td>
                  ))}
                </tr>
                <tr>
                  <td>Growth Outlook</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.growth}</td>
                  ))}
                </tr>
                <tr>
                  <td>Difficulty</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.difficulty}</td>
                  ))}
                </tr>
                <tr>
                  <td>Min. Marks</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.minimumMarks}%</td>
                  ))}
                </tr>
                <tr>
                  <td>Streams</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.recommendedStreams.join(', ')}</td>
                  ))}
                </tr>
                <tr>
                  <td>Key Skills</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>{c.requiredSkills.join(', ')}</td>
                  ))}
                </tr>
                <tr>
                  <td>Roadmap</td>
                  {comparedCareers.map((c) => (
                    <td key={c.id}>
                      <Link to={`/career/${c.slug}`} className="compare-roadmap-link">
                        <span>View Roadmap</span>
                        <ArrowRight size={13} />
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {onRestart && (
        <div className="results-actions">
          <Button variant="secondary" onClick={onRestart} icon={RotateCcw}>
            Start New Assessment
          </Button>
        </div>
      )}
    </motion.div>
  );
};

export default CareerResults;
