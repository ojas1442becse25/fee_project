import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, ArrowRight, Trash2, Sparkles } from 'lucide-react';
import useSavedCareers from '../../hooks/useSavedCareers';
import SkillTag from '../../components/ui/SkillTag';
import Button from '../../components/ui/Button';

const SavedCareers = () => {
  const { savedCareers, savedCount, toggleSave, clearSaved } = useSavedCareers();

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card dash-page-header-row">
        <div>
          <span className="eyebrow-pill">
            <Bookmark size={12} />
            <span>Shortlist</span>
          </span>
          <h1 className="dash-welcome-title">Saved Careers</h1>
          <p className="dash-welcome-sub">
            Your bookmarked career roadmaps — {savedCount}{' '}
            {savedCount === 1 ? 'pathway' : 'pathways'} saved locally.
          </p>
        </div>

        {savedCareers.length > 0 && (
          <Button variant="danger" size="sm" onClick={clearSaved} icon={Trash2}>
            Clear All
          </Button>
        )}
      </div>

      {savedCareers.length === 0 ? (
        <div className="saved-empty surface-card">
          <div className="saved-empty-icon-wrap">
            <Bookmark size={30} />
          </div>
          <h2>No saved careers yet</h2>
          <p>
            Save careers from your personalized results or the career directory to compare them and track their roadmaps here.
          </p>
          <div className="saved-empty-actions">
            <Link to="/career-discovery" className="btn btn-primary">
              <span>Take Career Assessment</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/#career-library" className="btn btn-secondary">
              <span>Explore Directory</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="saved-grid">
          {savedCareers.map((career, index) => (
            <motion.article
              key={career.id}
              className="saved-card surface-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
            >
              <div className="saved-card-head">
                <div>
                  <span className="detail-category">{career.category}</span>
                  <h2 className="saved-card-title">{career.title}</h2>
                </div>

                {career.matchScore !== undefined && (
                  <div className="saved-match">
                    <span className="saved-match-num">{career.matchScore}%</span>
                    <span className="saved-match-label">match</span>
                  </div>
                )}
              </div>

              {career.personalReason && (
                <p className="saved-reason">
                  <Sparkles size={14} />
                  <span>{career.personalReason}</span>
                </p>
              )}

              <p className="saved-card-desc">{career.description}</p>

              <div className="saved-card-meta">
                <div>
                  <small>Sample Range</small>
                  <strong className="saved-card-salary">{career.salary}</strong>
                </div>
                <div>
                  <small>Growth Outlook</small>
                  <strong className="saved-card-growth">{career.growth}</strong>
                </div>
              </div>

              <div className="skills-tag-list">
                {career.requiredSkills.slice(0, 4).map((skill) => (
                  <SkillTag key={skill}>{skill}</SkillTag>
                ))}
              </div>

              <div className="saved-card-actions">
                <Link to={`/career/${career.slug}`} className="btn btn-primary btn-sm">
                  <span>View Details &amp; Roadmap</span>
                  <ArrowRight size={15} />
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => toggleSave(career)}
                  aria-label={`Remove ${career.title} from saved`}
                >
                  <Trash2 size={15} />
                  <span>Remove</span>
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default SavedCareers;
