import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, MapPin, Landmark, Loader2, RotateCcw, School, Info, ExternalLink, Wallet, X, ArrowRight,
} from 'lucide-react';
import { collegeApi } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import Footer from '../../components/home/Footer';

const PAGE_SIZE = 9;

const emptyFilters = { q: '', state: '', city: '', type: '', course: '', minFee: '', maxFee: '' };

const formatFee = (value) => (value === null || value === undefined
  ? '—'
  : `₹${Number(value).toLocaleString('en-IN')}`);

export default function CollegesPage() {
  useDocumentTitle('College Finder | Avenza');
  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [options, setOptions] = useState({ states: [], cities: [], types: [], courses: [] });
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: '', items: [], total: 0, pages: 1, error: '' });
  const [detailState, setDetailState] = useState({ open: false, loading: false, college: null, error: '' });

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
    collegeApi.options()
      .then((result) => setOptions({
        states: result?.states ?? [],
        cities: result?.cities ?? [],
        types: result?.types ?? [],
        courses: result?.courses ?? [],
      }))
      .catch(() => {});
  }, []);

  const requestKey = JSON.stringify({
    q: debouncedQuery,
    state: filters.state,
    city: filters.city,
    type: filters.type,
    course: filters.course,
    minFee: filters.minFee,
    maxFee: filters.maxFee,
    page,
  });

  useEffect(() => {
    let active = true;
    collegeApi.list({
      q: debouncedQuery || undefined,
      state: filters.state || undefined,
      city: filters.city || undefined,
      type: filters.type || undefined,
      course: filters.course || undefined,
      minFee: filters.minFee || undefined,
      maxFee: filters.maxFee || undefined,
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
          error: fetchError.message || 'Colleges could not be loaded.',
        });
      });
    return () => { active = false; };
  }, [requestKey, debouncedQuery, filters.state, filters.city, filters.type, filters.course, filters.minFee, filters.maxFee, page]);

  const loading = state.key !== requestKey;
  const error = state.key === requestKey ? state.error : '';
  const data = state;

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

  const openDetail = async (collegeId) => {
    setDetailState({ open: true, loading: true, college: null, error: '' });
    try {
      const detail = await collegeApi.detail(collegeId);
      setDetailState({ open: true, loading: false, college: detail, error: '' });
    } catch (loadError) {
      setDetailState({
        open: true,
        loading: false,
        college: null,
        error: loadError.message || 'College details could not be loaded.',
      });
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
          <span className="section-kicker">College Finder</span>
          <h1 className="catalog-title">Find colleges that fit your budget</h1>
          <p className="catalog-subtitle">
            Browse the sample institution catalogue, filter by course, state, city, institution type and annual fee,
            then open any college to inspect courses, entrance exams and related career pathways.
          </p>
          <div className="catalog-note">
            <Info size={15} />
            <span>
              Institution names, seats and fee ranges are illustrative sample data for demonstration. Confirm every
              figure with the official college website before applying.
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
              placeholder="Search college, city or state…"
              aria-label="Search colleges"
            />
          </label>

          <label className="catalog-field">
            <span>Course</span>
            <select value={filters.course} onChange={(event) => patch({ course: event.target.value })}>
              <option value="">All courses</option>
              {options.courses.map((course) => <option key={course} value={course}>{course}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>State</span>
            <select value={filters.state} onChange={(event) => patch({ state: event.target.value, city: '' })}>
              <option value="">All states</option>
              {options.states.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>City</span>
            <select value={filters.city} onChange={(event) => patch({ city: event.target.value })}>
              <option value="">All cities</option>
              {options.cities.map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>Type</span>
            <select value={filters.type} onChange={(event) => patch({ type: event.target.value })}>
              <option value="">Any type</option>
              {options.types.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>

          <label className="catalog-field">
            <span>Min annual fee</span>
            <input
              type="number"
              min="0"
              value={filters.minFee}
              onChange={(event) => patch({ minFee: event.target.value })}
              placeholder="₹"
            />
          </label>

          <label className="catalog-field">
            <span>Max annual fee</span>
            <input
              type="number"
              min="0"
              value={filters.maxFee}
              onChange={(event) => patch({ maxFee: event.target.value })}
              placeholder="₹"
            />
          </label>

          <button type="button" className="catalog-reset" onClick={reset}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="catalog-header-row">
          <span className="catalog-result-count">
            {loading ? 'Loading colleges…' : `${data.total} college${data.total === 1 ? '' : 's'} found`}
          </span>
          <span className="catalog-result-count">Page {page} of {data.pages || 1}</span>
        </div>

        {error && <p className="catalog-error" role="alert">{error}</p>}

        {loading ? (
          <CatalogSkeleton count={6} />
        ) : data.items.length === 0 ? (
          <div className="catalog-empty surface-card">
            <School size={26} />
            <strong>No colleges matched those filters.</strong>
            <p>Try removing the fee range or selecting a different course or state.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>Clear filters</button>
          </div>
        ) : (
          <div className="catalog-grid">
            {data.items.map((college) => (
              <motion.article
                key={college.collegeId}
                className="college-card surface-card-interactive"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="catalog-card-top">
                  <span className="catalog-card-category">{college.institutionType}</span>
                  {college.isDemo && <span className="illustrative-badge">Illustrative</span>}
                </div>

                <h2 className="college-name">{college.name}</h2>
                <span className="college-location">
                  <MapPin size={13} /> {college.city}, {college.state}
                </span>

                <div className="catalog-card-meta">
                  <span className="catalog-meta-pill">
                    <Landmark size={12} /> {college.courses.length} course{college.courses.length === 1 ? '' : 's'}
                  </span>
                  <span className="catalog-meta-pill emerald">
                    <Wallet size={12} />
                    {formatFee(college.annualFeeMin ?? college.feeMin)} / yr
                  </span>
                </div>

                <p className="catalog-card-desc">
                  {college.courses.slice(0, 4).join(' · ') || 'Course mapping is being updated.'}
                </p>

                {college.exams.length > 0 && (
                  <div className="exam-career-tags">
                    {college.exams.slice(0, 4).map((exam) => (
                      <span key={exam} className="exam-career-tag">{exam}</span>
                    ))}
                  </div>
                )}

                <div className="catalog-card-footer">
                  <button
                    type="button"
                    className="catalog-link"
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                    onClick={() => openDetail(college.collegeId)}
                  >
                    View courses &amp; careers <ArrowRight size={13} />
                  </button>
                  {college.website && (
                    <a
                      href={college.website}
                      target="_blank"
                      rel="noreferrer"
                      className="catalog-link"
                    >
                      Official site <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {(data.pages || 1) > 1 && (
          <div className="catalog-pagination">
            <button type="button" className="catalog-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</button>
            {pageNumbers.map((number) => (
              <button
                key={number}
                type="button"
                className={`catalog-page-btn ${number === page ? 'active' : ''}`}
                onClick={() => setPage(number)}
              >
                {number}
              </button>
            ))}
            <button type="button" className="catalog-page-btn" onClick={() => setPage((p) => Math.min(data.pages || 1, p + 1))} disabled={page >= (data.pages || 1)}>Next</button>
          </div>
        )}
      </div>

      {detailState.open && (
        <div
          className="catalog-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="College details"
          onClick={() => setDetailState({ open: false, loading: false, college: null, error: '' })}
        >
          <div className="catalog-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="catalog-modal-head">
              <div>
                <span className="section-kicker">
                  {detailState.college?.institution_type || 'Institution'}
                </span>
                <h2>{detailState.college?.name || 'Loading college…'}</h2>
                {detailState.college && (
                  <p className="detail-muted">
                    {detailState.college.city}, {detailState.college.state} · Illustrative sample fee {formatFee(detailState.college.fee_min)} – {formatFee(detailState.college.fee_max)}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="catalog-icon-btn"
                onClick={() => setDetailState({ open: false, loading: false, college: null, error: '' })}
                aria-label="Close college details"
              >
                <X size={16} />
              </button>
            </div>

            {detailState.loading ? (
              <div className="catalog-loading"><Loader2 size={18} className="spinning" /> Loading courses…</div>
            ) : detailState.error ? (
              <p className="catalog-error" role="alert">{detailState.error}</p>
            ) : detailState.college ? (
              <>
                {detailState.college.notes && (
                  <p className="detail-outlook">{detailState.college.notes}</p>
                )}

                <div>
                  <span className="section-subheading">Available Courses &amp; Entrance Exams</span>
                  {detailState.college.courses?.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Course</th>
                            <th>Level</th>
                            <th>Duration</th>
                            <th>Annual fee</th>
                            <th>Exams</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailState.college.courses.map((course) => (
                            <tr key={course.course_id}>
                              <td>{course.name}</td>
                              <td>{course.level}</td>
                              <td>{course.duration_years} yr</td>
                              <td>{formatFee(course.annual_fee)}</td>
                              <td>{course.exams || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="detail-muted">No courses are currently mapped to this college.</p>
                  )}
                </div>

                {detailState.college.careers?.length > 0 && (
                  <div>
                    <span className="section-subheading">Related Career Pathways</span>
                    <div className="related-career-tags">
                      {detailState.college.careers.map((career) => (
                        <Link key={career.slug} to={`/career/${career.slug}`} className="related-career-tag">
                          {career.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="catalog-card-footer">
                  {detailState.college.website ? (
                    <a href={detailState.college.website} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      <span>Visit official site</span>
                      <ExternalLink size={14} />
                    </a>
                  ) : <span className="detail-muted">Official website not listed</span>}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setDetailState({ open: false, loading: false, college: null, error: '' })}
                  >
                    Done
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
