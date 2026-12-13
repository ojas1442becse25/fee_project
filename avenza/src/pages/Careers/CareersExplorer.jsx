import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  GitCompare,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  RotateCcw,
  Info,
} from 'lucide-react';
import {
  fetchCareers,
  fetchCareerMeta,
} from '../../services/careerService';
import useSavedCareers from '../../hooks/useSavedCareers';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Footer from '../../components/home/Footer';
import SkillTag from '../../components/ui/SkillTag';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: 'title', label: 'Alphabetical' },
  { value: 'salary_desc', label: 'Highest salary' },
  { value: 'salary_asc', label: 'Lowest salary' },
  { value: 'growth', label: 'Growth outlook' },
  { value: 'marks', label: 'Lowest marks needed' },
];

const emptyFilters = {
  q: '',
  category: '',
  stream: '',
  growth: '',
  maxMarks: '',
  sort: 'title',
};

export default function CareersExplorer() {
  useDocumentTitle('Career Explorer | Avenza');
  const navigate = useNavigate();
  const { isSaved, toggleSave } = useSavedCareers();

  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ categories: [], streams: [] });
  const [dataState, setDataState] = useState({ key: '', items: [], total: 0, pages: 1, error: '' });
  const [compareIds, setCompareIds] = useState([]);
  const [compareLabels, setCompareLabels] = useState({});
  const abortRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextQuery = filters.q.trim();
      setDebouncedQuery((prev) => {
        if (prev !== nextQuery) setPage(1);
        return nextQuery;
      });
    }, 320);
    return () => clearTimeout(timer);
  }, [filters.q]);

  useEffect(() => {
    fetchCareerMeta()
      .then((result) => setMeta({
        categories: result?.categories ?? [],
        streams: result?.streams ?? [],
      }))
      .catch(() => {
        // The filter bar degrades gracefully to free-text search when meta fails.
      });
  }, []);

  const requestKey = JSON.stringify({
    q: debouncedQuery,
    category: filters.category,
    stream: filters.stream,
    growth: filters.growth,
    maxMarks: filters.maxMarks,
    sort: filters.sort,
    page,
  });

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    fetchCareers({
      q: debouncedQuery || undefined,
      category: filters.category || undefined,
      stream: filters.stream || undefined,
      growth: filters.growth || undefined,
      maxMarks: filters.maxMarks || undefined,
      sort: filters.sort,
      page,
      limit: PAGE_SIZE,
    }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDataState({
          key: requestKey,
          items: result?.items ?? [],
          total: result?.total ?? 0,
          pages: result?.pages ?? 1,
          error: '',
        });
      })
      .catch((fetchError) => {
        if (fetchError.name === 'AbortError') return;
        setDataState({
          key: requestKey,
          items: [],
          total: 0,
          pages: 1,
          error: fetchError.message || 'The career catalogue could not be loaded.',
        });
      });

    return () => controller.abort();
  }, [requestKey, debouncedQuery, filters.category, filters.stream, filters.growth, filters.maxMarks, filters.sort, page]);

  const loading = dataState.key !== requestKey;
  const error = dataState.key === requestKey ? dataState.error : '';
  const data = dataState;

  const pageNumbers = useMemo(() => {
    const total = data.pages || 1;
    const start = Math.max(1, Math.min(page - 2, total - 4));
    const end = Math.min(total, start + 4);
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
  }, [data.pages, page]);

  const patch = (changes) => {
    setFilters((current) => ({ ...current, ...changes }));
    if (!('q' in changes) || Object.keys(changes).length > 1) {
      setPage(1);
    }
  };

  const reset = () => {
    setFilters(emptyFilters);
    setDebouncedQuery('');
    setPage(1);
  };

  const toggleCompare = (career) => {
    setCompareIds((current) => {
      if (current.includes(career.slug)) return current.filter((slug) => slug !== career.slug);
      if (current.length >= 3) return [...current.slice(1), career.slug];
      return [...current, career.slug];
    });
    setCompareLabels((labels) => ({ ...labels, [career.slug]: career.title }));
  };

  const openComparison = () => {
    if (compareIds.length < 2) return;
    navigate(`/careers/compare?slugs=${compareIds.join(',')}`);
  };

  return (
    <div className="catalog-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container catalog-shell">
        <motion.header
          className="catalog-header surface-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="section-kicker">Career Directory</span>
          <h1 className="catalog-title">Explore every career pathway</h1>
          <p className="catalog-subtitle">
            Search the complete 60-career catalogue, filter by category, recommended stream, growth outlook, and marks
            benchmark, then open any roadmap or compare up to three careers side by side.
          </p>
          <div className="catalog-note">
            <Info size={15} />
            <span>
              Salary ranges, fees and eligibility thresholds are illustrative sample data created for this project —
              always confirm details with official institutions.
            </span>
          </div>
        </motion.header>

        <div className="catalog-controls surface-card">
          <label className="catalog-search">
            <Search size={16} />
            <input
              type="search"
              value={filters.q}
              onChange={(event) => patch({ q: event.target.value })}
              placeholder="Search careers, skills, exams or courses…"
              aria-label="Search careers"
            />
          </label>

          <label className="catalog-field">
            <span>Category</span>
            <select value={filters.category} onChange={(event) => patch({ category: event.target.value })}>
              <option value="">All categories</option>
              {meta.categories.map((category) => (
                <option key={category.category_id ?? category.name} value={category.name}>
                  {category.name} ({category.career_count})
                </option>
              ))}
            </select>
          </label>

          <label className="catalog-field">
            <span>Stream</span>
            <select value={filters.stream} onChange={(event) => patch({ stream: event.target.value })}>
              <option value="">Any stream</option>
              {meta.streams.map((stream) => (
                <option key={stream} value={stream}>{stream}</option>
              ))}
            </select>
          </label>

          <label className="catalog-field">
            <span>Growth</span>
            <select value={filters.growth} onChange={(event) => patch({ growth: event.target.value })}>
              <option value="">Any outlook</option>
              <option value="Very High">Very High</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
            </select>
          </label>

          <label className="catalog-field">
            <span>Max marks</span>
            <input
              type="number"
              min="0"
              max="100"
              value={filters.maxMarks}
              onChange={(event) => patch({ maxMarks: event.target.value })}
              placeholder="e.g. 80"
            />
          </label>

          <label className="catalog-field">
            <span>Sort by</span>
            <select value={filters.sort} onChange={(event) => patch({ sort: event.target.value })}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <button type="button" className="catalog-reset" onClick={reset}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="catalog-header-row">
          <span className="catalog-result-count">
            {loading ? 'Loading catalogue…' : `${data.total} career${data.total === 1 ? '' : 's'} found`}
          </span>
          <span className="catalog-result-count">
            <SlidersHorizontal size={13} /> Page {page} of {data.pages || 1}
          </span>
        </div>

        {error && <p className="catalog-error" role="alert">{error}</p>}

        {loading ? (
          <CatalogSkeleton count={6} />
        ) : data.items.length === 0 ? (
          <div className="catalog-empty surface-card">
            <strong>No careers matched those filters.</strong>
            <p>Try a broader search, a different stream, or remove the marks threshold.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="catalog-grid">
            {data.items.map((career) => {
              const saved = isSaved(career.slug);
              const comparing = compareIds.includes(career.slug);
              return (
                <motion.article
                  key={career.slug}
                  className="catalog-card surface-card-interactive"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="catalog-card-top">
                    <span className="catalog-card-category">{career.category}</span>
                    {career.isDemo && <span className="illustrative-badge">Illustrative data</span>}
                  </div>

                  <h2 className="catalog-card-title">{career.title}</h2>
                  <p className="catalog-card-desc">{career.description}</p>

                  <div className="catalog-card-meta">
                    <span className="catalog-meta-pill emerald">{career.salary}</span>
                    <span className="catalog-meta-pill">{career.growth} growth</span>
                    <span className="catalog-meta-pill">{career.difficulty} difficulty</span>
                    <span className="catalog-meta-pill amber">{career.minimumMarks}% benchmark</span>
                  </div>

                  <div className="catalog-card-skills">
                    {(career.requiredSkills ?? []).slice(0, 3).map((skill) => (
                      <SkillTag key={skill}>{skill}</SkillTag>
                    ))}
                  </div>

                  <div className="catalog-card-meta">
                    {(career.streams ?? []).map((stream) => (
                      <span key={stream} className="catalog-meta-pill">{stream}</span>
                    ))}
                  </div>

                  <div className="catalog-card-footer">
                    <Link to={`/career/${career.slug}`} className="catalog-link">
                      View roadmap <ArrowRight size={14} />
                    </Link>
                    <div className="catalog-card-actions">
                      <button
                        type="button"
                        className={`catalog-icon-btn ${comparing ? 'active' : ''}`}
                        onClick={() => toggleCompare(career)}
                        aria-pressed={comparing}
                        aria-label={comparing ? `Remove ${career.title} from comparison` : `Compare ${career.title}`}
                        title="Add to comparison"
                      >
                        <GitCompare size={15} />
                      </button>
                      <button
                        type="button"
                        className={`catalog-icon-btn ${saved ? 'saved' : ''}`}
                        onClick={() => toggleSave(career)}
                        aria-pressed={saved}
                        aria-label={saved ? `Remove ${career.title} from saved` : `Save ${career.title}`}
                        title={saved ? 'Saved to dashboard' : 'Save career'}
                      >
                        {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {(data.pages || 1) > 1 && (
          <div className="catalog-pagination" aria-label="Catalogue pagination">
            <button
              type="button"
              className="catalog-page-btn"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              Prev
            </button>
            {pageNumbers.map((number) => (
              <button
                key={number}
                type="button"
                className={`catalog-page-btn ${number === page ? 'active' : ''}`}
                onClick={() => setPage(number)}
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </button>
            ))}
            <button
              type="button"
              className="catalog-page-btn"
              onClick={() => setPage((current) => Math.min(data.pages || 1, current + 1))}
              disabled={page >= (data.pages || 1)}
            >
              Next
            </button>
          </div>
        )}

        {compareIds.length > 0 && (
          <div className="compare-tray" role="region" aria-label="Comparison tray">
            <span className="compare-tray-label">Compare ({compareIds.length}/3)</span>
            {compareIds.map((slug) => (
              <span key={slug} className="compare-chip">
                {compareLabels[slug] ?? slug}
                <button
                  type="button"
                  aria-label={`Remove ${compareLabels[slug] ?? slug}`}
                  onClick={() => setCompareIds((current) => current.filter((item) => item !== slug))}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openComparison}
              disabled={compareIds.length < 2}
            >
              Compare side by side
            </button>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
