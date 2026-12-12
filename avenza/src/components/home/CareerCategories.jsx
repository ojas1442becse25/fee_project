import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Code,
  Brain,
  Database,
  Shield,
  Palette,
  HeartPulse,
  Scale,
  Building2,
  Gamepad2,
  Calculator,
  LineChart,
  Microscope,
  Pill,
  Dna,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Search,
  Layers,
} from 'lucide-react';
import { listCareers } from '../../services/careerService';
import useSavedCareers from '../../hooks/useSavedCareers';
import './CareerCategories.css';

const ICON_BY_SLUG = {
  'software-engineer': Code,
  'ai-engineer': Brain,
  'data-scientist': Database,
  'cyber-security-analyst': Shield,
  'ui-ux-designer': Palette,
  'game-developer': Gamepad2,
  doctor: HeartPulse,
  pharmacist: Pill,
  biotechnologist: Dna,
  lawyer: Scale,
  'ias-officer': Building2,
  'chartered-accountant': Calculator,
  'business-analyst': LineChart,
  'research-scientist': Microscope,
};

const FILTER_TABS = [
  { id: 'all', label: 'All Pathways' },
  { id: 'Technology', label: 'Technology' },
  { id: 'Medical', label: 'Medical & Bio' },
  { id: 'Creative', label: 'Creative & Design' },
  { id: 'Business', label: 'Business' },
  { id: 'Government', label: 'Law & Public Service' },
  { id: 'Research', label: 'Research' },
];

export default function CareerCategories() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const allCareers = useMemo(() => listCareers(), []);
  const { isSaved, toggleSave } = useSavedCareers();

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCareers.filter((career) => {
      const matchesTab =
        filter === 'all' ||
        career.category === filter ||
        (filter === 'Government' && career.category.startsWith('Government'));
      if (!matchesTab) return false;
      if (!q) return true;
      const haystack = [
        career.title,
        career.category,
        career.description,
        career.futureOutlook,
        ...(career.interests ?? []),
        ...(career.requiredSkills ?? []),
        ...(career.recommendedStreams ?? []),
        ...(career.roadmap ?? []).map((stage) => `${stage.stage ?? ''} ${stage.detail ?? ''}`),
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [allCareers, filter, search]);

  return (
    <section id="career-library" className="career-categories-section" aria-label="Career Explorer">
      <div className="container">
        <div className="categories-header-wrap">
          <div>
            <span className="eyebrow-pill">
              <Layers size={12} />
              <span>Career Directory</span>
            </span>
            <h2 className="section-heading-title">
              Explore all {allCareers.length} curated career roadmaps.
            </h2>
          </div>

          <div className="library-search-wrap">
            <Search size={16} className="library-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search careers, skills, or stream (e.g. PCM, Figma)..."
              aria-label="Search career roadmaps"
              className="library-search-input"
            />
          </div>
        </div>

        <div className="category-filter-bar" role="group" aria-label="Filter careers by category">
          {FILTER_TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`filter-tab-pill ${filter === id ? 'active' : ''}`}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
          <span className="filter-result-count">
            Showing {filteredCareers.length} of {allCareers.length}
          </span>
        </div>

        {filteredCareers.length === 0 ? (
          <div className="library-empty-state surface-card">
            <p>No career roadmaps matched &ldquo;{search}&rdquo;.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setFilter('all');
                setSearch('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="categories-grid">
            {filteredCareers.map((career) => {
              const Icon = ICON_BY_SLUG[career.slug] || Code;
              const saved = isSaved(career.id);
              return (
                <motion.article
                  key={career.id}
                  className="category-card surface-card-interactive"
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="category-card-top">
                    <div className="category-icon-wrapper">
                      <Icon size={20} />
                    </div>
                    <div className="category-top-actions">
                      <span className="category-demand-badge">{career.growth} Growth</span>
                      <button
                        type="button"
                        className={`category-bookmark-btn ${saved ? 'saved' : ''}`}
                        onClick={() => toggleSave(career)}
                        aria-label={saved ? `Remove ${career.title} from saved` : `Save ${career.title}`}
                        aria-pressed={saved}
                        title={saved ? 'Saved to Dashboard' : 'Save Career'}
                      >
                        {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                      </button>
                    </div>
                  </div>

                  <span className="category-eyebrow">{career.category}</span>
                  <h3 className="category-label">{career.title}</h3>
                  <p className="category-short-desc">{career.description}</p>

                  <div className="category-skills-row">
                    {career.requiredSkills.slice(0, 3).map((skill) => (
                      <span key={skill} className="mini-skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="category-salary-row">
                    <div>
                      <span className="salary-label">Sample Range</span>
                      <strong className="salary-val">{career.salary}</strong>
                    </div>
                    <div className="stream-align-right">
                      <span className="salary-label">Streams</span>
                      <strong className="stream-val">{career.recommendedStreams.join(' / ')}</strong>
                    </div>
                  </div>

                  <Link to={`/career/${career.slug}`} className="category-card-footer">
                    <span>View Roadmap &amp; Details</span>
                    <ArrowRight size={15} className="category-arrow" />
                  </Link>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
