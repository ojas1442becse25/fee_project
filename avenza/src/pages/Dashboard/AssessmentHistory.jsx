import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  History, Loader2, ChevronDown, ChevronUp, ArrowRight, X, Sparkles, ClipboardList,
} from 'lucide-react';
import { assessmentApi } from '../../services/api';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export default function AssessmentHistory() {
  useDocumentTitle('Assessment History | Avenza');
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [answers, setAnswers] = useState(null);

  useEffect(() => {
    let active = true;
    assessmentApi.list()
      .then((result) => {
        if (active) setItems(result?.items ?? []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Assessment history could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const openAssessment = async (assessmentId) => {
    if (openId === assessmentId) {
      setOpenId(null);
      setDetail(null);
      setAnswers(null);
      return;
    }
    setOpenId(assessmentId);
    setDetail(null);
    setAnswers(null);
    setDetailLoading(true);
    setError('');
    try {
      const [detailData, answerData] = await Promise.all([
        assessmentApi.detail(assessmentId),
        assessmentApi.answers(assessmentId).catch(() => null),
      ]);
      setDetail(detailData);
      setAnswers(answerData?.items ?? []);
    } catch (detailError) {
      setError(detailError.message || 'That assessment could not be loaded.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card dash-page-header-row">
        <div>
          <span className="section-kicker">Assessment History</span>
          <h1 className="dash-welcome-title">Assessment history</h1>
          <p className="dash-welcome-sub">
            Every attempt keeps its recorded answers and match breakdown. Reopen any submission to compare how your fit scores changed.
          </p>
        </div>
        <Link to="/career-discovery" className="btn btn-primary btn-sm">
          <Sparkles size={15} />
          <span>New assessment</span>
        </Link>
      </div>

      {error && <p className="catalog-error" role="alert">{error}</p>}

      {loading ? (
        <CatalogSkeleton variant="rows" count={3} />
      ) : items.length === 0 ? (
        <div className="catalog-empty surface-card">
          <History size={28} />
          <strong>No assessments stored yet.</strong>
          <p>Complete the six-step assessment while signed in and it will appear here.</p>
          <Link to="/career-discovery" className="btn btn-primary btn-sm">
            <span>Start assessment</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="history-list">
          {items.map((item) => {
            const assessmentId = item.assessment_id ?? item.assessmentId;
            const isOpen = openId === assessmentId;
            return (
              <div key={assessmentId} className="surface-card history-card">
                <div className="history-main">
                  <span className="history-date">
                    <ClipboardList size={12} /> #{assessmentId} · {formatDate(item.submitted_at ?? item.submittedAt)}
                  </span>
                  <span className="history-top-career">
                    {item.top_career ?? item.topCareer ?? 'No top career recorded'}
                  </span>
                  <span className="history-date">
                    {item.source ?? 'assessment'} · {item.recommendation_count ?? item.recommendationCount ?? 0} recommendations
                  </span>
                </div>

                <div className="history-stats">
                  <div className="history-stat">
                    <span>Average</span>
                    <strong>{item.average_score ?? item.averageScore ?? '—'}%</strong>
                  </div>
                  <div className="history-stat">
                    <span>Best</span>
                    <strong>{item.best_score ?? item.bestScore ?? '—'}%</strong>
                  </div>
                  <div className="history-stat">
                    <span>Engine</span>
                    <strong>{(item.engine_version ?? item.engineVersion ?? '—').toString()}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openAssessment(assessmentId)}
                >
                  {isOpen ? <X size={14} /> : <ChevronDown size={14} />}
                  <span>{isOpen ? 'Close' : 'View attempt'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {openId !== null && (
        <section className="history-detail surface-card" aria-label="Assessment detail">
          <div className="history-detail-head">
            <div>
              <span className="pane-tag">Attempt #{openId} · Snapshot Saved at Submission</span>
              <h2 className="roadmap-progress-title">
                {detailLoading ? 'Loading attempt…' : detail?.profile?.name || 'Stored assessment'}
              </h2>
            </div>
            <button type="button" className="catalog-icon-btn" onClick={() => { setOpenId(null); setDetail(null); setAnswers(null); }} aria-label="Close detail">
              <ChevronUp size={16} />
            </button>
          </div>

          {detailLoading ? (
            <div className="catalog-loading"><Loader2 size={18} className="spinning" /> Loading…</div>
          ) : detail ? (
            <>
              <p className="detail-outlook">
                <strong>Historical snapshot (frozen at submission):</strong> {detail.profile?.stream} stream · {detail.profile?.marks}% marks · goal {detail.profile?.careerGoal || 'open'}
                {' '}· submitted {formatDate(detail.submittedAt)}. Subsequent profile edits do not overwrite these stored scores.
              </p>

              <div>
                {detail.results.map((career, index) => (
                  <Link
                    key={`${career.slug}-${index}`}
                    to={`/career/${career.slug}`}
                    className="history-result-row"
                  >
                    <span>
                      <strong>#{index + 1} {career.title}</strong>
                      <span className="detail-muted"> · {career.category} · stored score</span>
                    </span>
                    <span className="history-result-score">{career.matchScore}%</span>
                  </Link>
                ))}
              </div>

              {answers?.length > 0 && (
                <div>
                  <span className="section-subheading">Recorded answers</span>
                  <div className="catalog-card-skills">
                    {answers.map((answer, index) => (
                      <span key={`${answer.question_key}-${answer.answer_value}-${index}`} className="catalog-meta-pill">
                        {answer.question_key}: {answer.answer_value}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="catalog-card-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/career-recommendations')}>
                  <span>Open latest assessment results</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </>
          ) : (
            <p className="detail-muted">This attempt could not be displayed.</p>
          )}
        </section>
      )}
    </motion.div>
  );
}
