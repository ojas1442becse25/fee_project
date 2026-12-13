import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import {
  Search, RotateCcw, Award, Info, ExternalLink, Bookmark, BookmarkCheck,
  BadgeCheck, ShieldAlert,
} from 'lucide-react';
import { scholarshipApi } from '../../services/api';
import { selectIsAuthenticated } from '../../store/appSlice';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import Footer from '../../components/home/Footer';

const PAGE_SIZE = 9;

const emptyFilters = { q: '', level: '', stream: '', category: '', verified: '', minAmount: '' };

const formatAmount = (value) => (value === null || value === undefined
  ? 'Variable'
  : `₹${Number(value).toLocaleString('en-IN')}`);

export default function ScholarshipsPage() {
  useDocumentTitle('Scholarships | Avenza');
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [options, setOptions] = useState({ levels: [], streams: [], categories: [] });
  const [savedIds, setSavedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: '', items: [], total: 0, pages: 1, error: '' });
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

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
    scholarshipApi.options()
      .then((result) => setOptions({
        levels: result?.levels ?? [],
        streams: result?.streams ?? [],
        categories: result?.categories ?? [],
      }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    scholarshipApi.saved()
      .then((result) => {
        if (active) setSavedIds((result?.items ?? []).map((item) => item.scholarshipId));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isAuthenticated]);

  const requestKey = JSON.stringify({
    q: debouncedQuery,
    level: filters.level,
    stream: filters.stream,
    category: filters.category,
    verified: filters.verified,
    minAmount: filters.minAmount,
    page,
  });

  useEffect(() => {
    let active = true;
    scholarshipApi.list({
      q: debouncedQuery || undefined,
      level: filters.level || undefined,
      stream: filters.stream || undefined,
      category: filters.category || undefined,
      verified: filters.verified || undefined,
      minAmount: filters.minAmount || undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((result) => {
        if (!active) return;
        setState({
          key: requestKey,
          items: result?.items ?? [],
          total: result?.total ?? 0,
          pages: result?.pages ?? 1,
          error: '',
        });
      })
      .catch((fetchError) => {
        if (!active) return;
        setState({
          key: requestKey,
          items: [],
          total: 0,
          pages: 1,
          error: fetchError.message || 'Scholarships could not be loaded.',
        });
      });
    return () => { active = false; };
  }, [requestKey, debouncedQuery, filters.level, filters.stream, filters.category, filters.verified, filters.minAmount, page]);

  const loading = state.key !== requestKey;
  const error = actionError || (state.key === requestKey ? state.error : '');
  const data = state;
  const effectiveSavedIds = isAuthenticated ? savedIds : [];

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

  const toggleSaved = async (scholarship) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setBusyId(scholarship.scholarshipId);
    setActionError('');
    try {
      if (effectiveSavedIds.includes(scholarship.scholarshipId)) {
        await scholarshipApi.unsave(scholarship.scholarshipId);
        setSavedIds((current) => current.filter((id) => id !== scholarship.scholarshipId));
      } else {
        await scholarshipApi.save(scholarship.scholarshipId);
        setSavedIds((current) => [...current, scholarship.scholarshipId]);
      }
    } catch (saveError) {
      setActionError(saveError.message || 'The scholarship could not be updated.');
    } finally {
      setBusyId(null);
    }
  };

  const pageNumbers = useMemo(() => {
    const total = data.pages || 1;
    const start = Math.max(1, Math.min(page - 2, total - 4));
    const end = Math.min(total, start + 4);
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
  }, [data.pages, page]);

  return (
    <div className="catalog-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container catalog-shell">
        <header className="catalog-header surface-card">
          <span className="section-kicker">Scholarship Directory</span>
          <h1 className="catalog-title">Fund your education</h1>
          <p className="catalog-subtitle">
            Filter scholarships by education level, stream, category, eligibility, minimum grant amount and
            verification status. Sign in to bookmark the ones you plan to apply for.
          </p>
          <div className="catalog-note">
            <Info size={15} />
            <span>
              Amounts and eligibility notes are illustrative samples. Verified listings still require confirmation on
              the provider&apos;s official portal.
            </span>
          </div>
        </header>

        <div className="catalog-controls surface-card">
          <label className="catalog-search">
            <Search size={16} />
            <input
              type="search"
              value={filters.q}
              onChange={(event) => patch({ q: event.target.value })}
              placeholder="Search name, provider or eligibility (e.g. income, 75%, female)…"
              aria-label="Search scholarships"
            />
          </label>

          <label className="catalog-field">
            <span>Level</span>
            <select value={filters.level} onChange={(event) => patch({ level: event.target.value })}>
              <option value="">All levels</option>
              {options.levels.map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>Stream</span>
            <select value={filters.stream} onChange={(event) => patch({ stream: event.target.value })}>
              <option value="">All streams</option>
              {options.streams.map((stream) => <option key={stream} value={stream}>{stream}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>Category</span>
            <select value={filters.category} onChange={(event) => patch({ category: event.target.value })}>
              <option value="">All categories</option>
              {options.categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>Min grant (₹)</span>
            <input
              type="number"
              min="0"
              value={filters.minAmount}
              onChange={(event) => patch({ minAmount: event.target.value })}
              placeholder="e.g. 50000"
            />
          </label>

          <label className="catalog-field">
            <span>Verification</span>
            <select value={filters.verified} onChange={(event) => patch({ verified: event.target.value })}>
              <option value="">Any status</option>
              <option value="true">Verified only</option>
              <option value="false">Sample / unverified</option>
            </select>
          </label>

          <button type="button" className="catalog-reset" onClick={reset}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="catalog-header-row">
          <span className="catalog-result-count">
            {loading ? 'Loading scholarships…' : `${data.total} scholarship${data.total === 1 ? '' : 's'} found`}
          </span>
          <span className="catalog-result-count">Page {page} of {data.pages || 1}</span>
        </div>

        {error && <p className="catalog-error" role="alert">{error}</p>}

        {loading ? (
          <CatalogSkeleton count={6} />
        ) : data.items.length === 0 ? (
          <div className="catalog-empty surface-card">
            <Award size={26} />
            <strong>No scholarships matched those filters.</strong>
            <p>Try removing the stream, minimum amount or verification filter.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>Clear filters</button>
          </div>
        ) : (
          <div className="catalog-grid">
            {data.items.map((scholarship) => {
              const saved = effectiveSavedIds.includes(scholarship.scholarshipId);
              return (
                <motion.article
                  key={scholarship.scholarshipId}
                  className="scholarship-card surface-card-interactive"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="catalog-card-top">
                    <span className="catalog-card-category">{scholarship.category}</span>
                    {scholarship.isVerified ? (
                      <span className="verified-pill"><BadgeCheck size={12} /> Verified</span>
                    ) : (
                      <span className="unverified-pill"><ShieldAlert size={12} /> Sample</span>
                    )}
                  </div>

                  <h2 className="catalog-card-title">{scholarship.name}</h2>
                  <span className="detail-muted">{scholarship.provider}</span>

                  <div className="catalog-card-meta">
                    <span className="scholarship-amount">{formatAmount(scholarship.amount)}</span>
                    <span className="catalog-meta-pill">{scholarship.educationLevel}</span>
                    <span className="catalog-meta-pill">{scholarship.stream}</span>
                  </div>

                  <p className="catalog-card-desc">{scholarship.eligibility}</p>

                  {scholarship.eligibleCourses.length > 0 && (
                    <div className="catalog-card-skills">
                      {scholarship.eligibleCourses.slice(0, 3).map((course) => (
                        <span key={course} className="mini-skill-chip">{course}</span>
                      ))}
                    </div>
                  )}

                  <div className="catalog-card-footer">
                    {scholarship.officialUrl ? (
                      <a href={scholarship.officialUrl} target="_blank" rel="noreferrer" className="catalog-link">
                        Official site <ExternalLink size={13} />
                      </a>
                    ) : <span className="detail-muted">No link listed</span>}
                    <button
                      type="button"
                      className={`catalog-icon-btn ${saved ? 'saved' : ''}`}
                      onClick={() => toggleSaved(scholarship)}
                      disabled={busyId === scholarship.scholarshipId}
                      aria-pressed={saved}
                      aria-label={saved ? `Unsave ${scholarship.name}` : `Save ${scholarship.name}`}
                    >
                      {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {(data.pages || 1) > 1 && (
          <div className="catalog-pagination">
            <button type="button" className="catalog-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</button>
            {pageNumbers.map((number) => (
              <button key={number} type="button" className={`catalog-page-btn ${number === page ? 'active' : ''}`} onClick={() => setPage(number)}>{number}</button>
            ))}
            <button type="button" className="catalog-page-btn" onClick={() => setPage((p) => Math.min(data.pages || 1, p + 1))} disabled={page >= (data.pages || 1)}>Next</button>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
