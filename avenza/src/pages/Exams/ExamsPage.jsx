import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, Loader2, RotateCcw, GraduationCap, Info, ExternalLink, ArrowRight, X,
} from 'lucide-react';
import { examApi } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import Footer from '../../components/home/Footer';

const PAGE_SIZE = 12;

export default function ExamsPage() {
  useDocumentTitle('Entrance Exams | Avenza');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: '', items: [], total: 0, pages: 1, error: '' });
  const [detailState, setDetailState] = useState({ open: false, loading: false, exam: null, error: '' });

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextQuery = query.trim();
      setDebouncedQuery((prev) => {
        if (prev !== nextQuery) setPage(1);
        return nextQuery;
      });
    }, 320);
    return () => clearTimeout(timer);
  }, [query]);

  const requestKey = JSON.stringify({ q: debouncedQuery, page });

  useEffect(() => {
    let active = true;
    examApi.list({ q: debouncedQuery || undefined, page, limit: PAGE_SIZE })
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
          error: fetchError.message || 'Entrance exams could not be loaded.',
        });
      });
    return () => { active = false; };
  }, [requestKey, debouncedQuery, page]);

  const loading = state.key !== requestKey;
  const error = state.key === requestKey ? state.error : '';
  const data = state;

  const openDetail = async (examId) => {
    setDetailState({ open: true, loading: true, exam: null, error: '' });
    try {
      const exam = await examApi.detail(examId);
      setDetailState({ open: true, loading: false, exam, error: '' });
    } catch (loadError) {
      setDetailState({
        open: true,
        loading: false,
        exam: null,
        error: loadError.message || 'Exam details could not be loaded.',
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
          <span className="section-kicker">Entrance Exam Directory</span>
          <h1 className="catalog-title">Know which exam opens which door</h1>
          <p className="catalog-subtitle">
            Every exam is linked to the careers and colleges that accept it. Search by exam name, then inspect
            linked pathways and accepting colleges.
          </p>
          <div className="catalog-note">
            <Info size={15} />
            <span>
              Eligibility text and websites are illustrative sample values. Always verify dates, syllabus and
              eligibility on the official exam portal.
            </span>
          </div>
        </header>

        <div className="catalog-controls surface-card">
          <label className="catalog-search">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search exams (JEE, NEET, CUET…)"
              aria-label="Search entrance exams"
            />
          </label>
          <button
            type="button"
            className="catalog-reset"
            onClick={() => { setQuery(''); setDebouncedQuery(''); setPage(1); }}
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="catalog-header-row">
          <span className="catalog-result-count">
            {loading ? 'Loading exams…' : `${data.total} exam${data.total === 1 ? '' : 's'} found`}
          </span>
          <span className="catalog-result-count">Page {page} of {data.pages || 1}</span>
        </div>

        {error && <p className="catalog-error" role="alert">{error}</p>}

        {loading ? (
          <CatalogSkeleton count={6} />
        ) : data.items.length === 0 ? (
          <div className="catalog-empty surface-card">
            <GraduationCap size={26} />
            <strong>No exams matched that search.</strong>
            <p>Try the exam code such as JEE or NEET.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setQuery(''); setDebouncedQuery(''); setPage(1); }}
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="catalog-grid">
            {data.items.map((exam) => (
              <motion.article
                key={exam.examId}
                className="exam-card surface-card-interactive"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="catalog-card-top">
                  <span className="exam-code">{exam.name}</span>
                  <span className="catalog-meta-pill">{exam.careerCount} careers</span>
                </div>
                <h2 className="catalog-card-title">{exam.fullName}</h2>
                <p className="catalog-card-desc">{exam.description}</p>

                <div>
                  <span className="section-subheading">Eligibility</span>
                  <p className="detail-outlook">{exam.eligibility}</p>
                </div>

                {exam.careers.length > 0 && (
                  <div className="exam-career-tags">
                    {exam.careers.slice(0, 5).map((career) => (
                      <span key={career} className="exam-career-tag">{career}</span>
                    ))}
                  </div>
                )}

                <div className="catalog-card-footer">
                  <button
                    type="button"
                    className="catalog-link"
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                    onClick={() => openDetail(exam.examId)}
                  >
                    Careers &amp; colleges <ArrowRight size={13} />
                  </button>
                  {exam.website && (
                    <a href={exam.website} target="_blank" rel="noreferrer" className="catalog-link">
                      Official portal <ExternalLink size={13} />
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
              <button key={number} type="button" className={`catalog-page-btn ${number === page ? 'active' : ''}`} onClick={() => setPage(number)}>{number}</button>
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
          aria-label="Exam details"
          onClick={() => setDetailState({ open: false, loading: false, exam: null, error: '' })}
        >
          <div className="catalog-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="catalog-modal-head">
              <div>
                <span className="section-kicker">
                  {detailState.exam?.name || 'Entrance Exam'}
                </span>
                <h2>{detailState.exam?.full_name || 'Loading exam…'}</h2>
              </div>
              <button
                type="button"
                className="catalog-icon-btn"
                onClick={() => setDetailState({ open: false, loading: false, exam: null, error: '' })}
                aria-label="Close exam details"
              >
                <X size={16} />
              </button>
            </div>

            {detailState.loading ? (
              <div className="catalog-loading"><Loader2 size={18} className="spinning" /> Loading exam details…</div>
            ) : detailState.error ? (
              <p className="catalog-error" role="alert">{detailState.error}</p>
            ) : detailState.exam ? (
              <>
                <p className="detail-outlook">{detailState.exam.description}</p>
                <div>
                  <span className="section-subheading">Eligibility Overview</span>
                  <p className="detail-outlook">{detailState.exam.eligibility}</p>
                </div>

                <div>
                  <span className="section-subheading">Related Career Pathways</span>
                  {detailState.exam.careers?.length ? (
                    <div className="related-career-tags">
                      {detailState.exam.careers.map((career) => (
                        <Link key={career.slug} to={`/career/${career.slug}`} className="related-career-tag">
                          {career.title}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="detail-muted">No career links recorded yet.</p>
                  )}
                </div>

                <div>
                  <span className="section-subheading">Sample Colleges Accepting This Exam</span>
                  {detailState.exam.colleges?.length ? (
                    <ul className="detail-link-list">
                      {detailState.exam.colleges.map((col) => (
                        <li key={col.college_id}>
                          {col.name} <span className="detail-muted">· {col.city}, {col.state}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="detail-muted">No college mapping recorded for this exam yet.</p>
                  )}
                </div>

                <div className="catalog-card-footer">
                  {detailState.exam.website ? (
                    <a href={detailState.exam.website} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      <span>Official portal</span>
                      <ExternalLink size={14} />
                    </a>
                  ) : <span className="detail-muted">Official website not listed</span>}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setDetailState({ open: false, loading: false, exam: null, error: '' })}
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
