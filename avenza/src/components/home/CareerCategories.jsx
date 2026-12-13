import { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import { fetchCareers, listCareers } from '../../services/careerService';
import useSavedCareers from '../../hooks/useSavedCareers';
import CatalogSkeleton from '../ui/CatalogSkeleton';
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

const PREVIEW_LIMIT = 12;

export default function CareerCategories() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [careers, setCareers] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('loading');
  const { isSaved, toggleSave } = useSavedCareers();

  useEffect(() => {
    let active = true;
    fetchCareers({ page: 1, limit: PREVIEW_LIMIT, sort: 'title' })
      .then((data) => {
        if (!active) return;
        setCareers(data?.items ?? []);
        setTotal(data?.total ?? 0);
        setStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        // The bundled catalogue is only a clearly-labelled offline fallback.
        const fallback = listCareers();
        setCareers(fallback);
        setTotal(fallback.length);
        setStatus('offline');
      });
    return () => { active = false; };
  }, []);

  const filterTabs = useMemo(() => {
    const names = Array.from(new Set(careers.map((career) => career.category)));
    return [{ id: 'all', label: 'All Pathways' }, ...names.slice(0, 6).map((name) => ({ id: name, label: name }))];
  }, [careers]);

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return careers.filter((career) => {
      const matchesTab = filter === 'all' || career.category === filter;
      if (!matchesTab) return false;
      if (!q) return true;
      const haystack = [
        career.title,
        career.category,
        career.description,
        ...(career.requiredSkills ?? []),
        ...(career.streams ?? []),
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [careers, filter, search]);

  return (
    <section id="career-library" className="career-categories-section" aria-label="Career Explorer">
      <div className="container">
        <div className="categories-header-wrap">
          <div>
            <span className="section-kicker">Career Directory</span>
            <h2 className="section-heading-title">
              {total ? `Explore ${total} career roadmaps in the catalogue.` : 'Explore the career catalogue.'}
            </h2>
            {status === 'offline' && (
              <p className="section-heading-copy">
                The API is offline, so this is the bundled 14-career preview. Results and saved careers need the
                server running.
              </p>
            )}
          </div>

          <div className="library-search-wrap">
            <Search size={16} className="library-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this preview by title, skill or stream…"
              aria-label="Search career roadmaps"
              className="library-search-input"
            />
          </div>
        </div>

        <div className="category-filter-bar" role="group" aria-label="Filter careers by category">
          {filterTabs.map(({ id, label }) => (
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
            Showing {Math.min(filteredCareers.length, 6)} of {total || careers.length} careers
          </span>
        </div>

        {status === 'loading' ? (
          <CatalogSkeleton count={6} />
        ) : filteredCareers.length === 0 ? (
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
            {filteredCareers.slice(0, 6).map((career) => {
              const Icon = ICON_BY_SLUG[career.slug] || Code;
              const saved = isSaved(career.slug);
              return (
                <motion.article
                  key={career.slug}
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

                  <span className="category-eyebrow">{career.category}</span>
                  <h3 className="category-label">{career.title}</h3>
                  <p className="category-short-desc">{career.description}</p>

                  <div className="category-salary-row">
                    <div>
                      <span className="salary-label">Sample Range</span>
                      <strong className="salary-val">{career.salary}</strong>
                    </div>
                    <div className="stream-align-right">
                      <span className="salary-label">Streams</span>
                      <strong className="stream-val">{(career.streams ?? []).join(' / ') || 'Open'}</strong>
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

        <div className="library-explorer-cta">
          <Link to="/careers" className="btn btn-secondary">
            <span>Open the full Career Explorer</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
