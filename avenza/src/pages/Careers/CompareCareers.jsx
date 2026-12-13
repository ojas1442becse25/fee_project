import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bot, GitCompare, Loader2, Sparkles, Trophy } from 'lucide-react';
import { fetchCompare } from '../../services/careerService';
import { aiApi } from '../../services/api';
import useAiAction from '../../hooks/useAiAction';
import AiGuidancePanel from '../../components/ai/AiGuidancePanel';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Footer from '../../components/home/Footer';

const ROWS = [
  ['Category', (career) => career.category],
  ['Your match', (career) => (career.matchScore === null || career.matchScore === undefined
    ? 'Complete the assessment'
    : `${career.matchScore}%`), true],
  ['Sample salary range', (career) => career.salary],
  ['Growth outlook', (career) => career.growth],
  ['Difficulty', (career) => career.difficulty],
  ['Marks benchmark', (career) => `${career.minimumMarks}%+`],
  ['Recommended streams', (career) => (career.recommendedStreams ?? []).join(' · ') || '—'],
  ['Core skills', (career) => (career.requiredSkills ?? []).join(', ') || '—'],
  ['Entrance exams', (career) => (career.exams ?? []).map((exam) => exam.name).join(', ') || '—'],
  ['Relevant courses', (career) => (career.courses ?? []).map((course) => course.name).join(', ') || '—'],
  ['Typical duration', (career) => (career.durationYears ? `${career.durationYears} years` : '—')],
  ['Eligibility', (career) => career.eligibility || '—'],
];

export default function CompareCareers() {
  useDocumentTitle('Compare Careers | Avenza');
  const [searchParams] = useSearchParams();
  const slugs = useMemo(
    () => (searchParams.get('slugs') || '').split(',').map((slug) => slug.trim()).filter(Boolean).slice(0, 3),
    [searchParams]
  );
  const [state, setState] = useState({ key: '', items: [], error: '' });
  const slugKey = slugs.join(',');
  const aiCompare = useAiAction(aiApi.compareSummary);

  useEffect(() => {
    if (slugs.length < 2) return undefined;
    const controller = new AbortController();
    fetchCompare(slugs, controller.signal)
      .then((result) => setState({ key: slugKey, items: result.items ?? [], error: '' }))
      .catch((fetchError) => {
        if (fetchError.name === 'AbortError') return;
        setState({ key: slugKey, items: [], error: fetchError.message || 'The comparison could not be loaded.' });
      });
    return () => controller.abort();
  }, [slugs, slugKey]);

  const loading = slugs.length >= 2 && state.key !== slugKey;
  const error = state.key === slugKey ? state.error : '';
  const items = useMemo(() => (state.key === slugKey ? state.items : []), [state, slugKey]);

  const bestIndex = useMemo(() => {
    let best = -1;
    let bestScore = -1;
    items.forEach((career, index) => {
      const score = Number(career.matchScore);
      if (Number.isFinite(score) && score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    return best;
  }, [items]);

  return (
    <div className="catalog-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container catalog-shell">
        <div className="catalog-header-row">
          <Link to="/careers" className="back-link">
            <ArrowLeft size={16} />
            <span>Back to Career Explorer</span>
          </Link>
          <Link to="/career-recommendations" className="back-link">
            <span>View your recommendations</span>
          </Link>
        </div>

        <header className="catalog-header surface-card">
          <span className="section-kicker">Side-by-Side Comparison</span>
          <h1 className="catalog-title">Compare career pathways</h1>
          <p className="catalog-subtitle">
            Two or three careers aligned on the same criteria. Match percentages are calculated from your saved
            assessment profile when you are signed in.
          </p>
        </header>

        {slugs.length < 2 ? (
          <div className="catalog-empty surface-card">
            <GitCompare size={26} />
            <strong>Select at least two careers to compare.</strong>
            <p>Use the compare button on any career card in the explorer.</p>
            <Link to="/careers" className="btn btn-primary btn-sm">Open Career Explorer</Link>
          </div>
        ) : loading ? (
          <CatalogSkeleton variant="rows" count={3} />
        ) : error ? (
          <p className="catalog-error" role="alert">{error}</p>
        ) : (
          <>
            <div className="compare-table-wrap surface-card">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col">Criteria</th>
                    {items.map((career, index) => (
                      <th key={career.slug} scope="col">
                        <Link to={`/career/${career.slug}`} className="catalog-link">
                          <span>{career.title}</span>
                          {index === bestIndex && <Trophy size={14} />}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, writer, highlight]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {items.map((career) => {
                        const value = writer(career);
                        return (
                          <td key={`${career.slug}-${label}`} className={highlight ? 'compare-highlight' : undefined}>
                            {value}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="catalog-note">
              <Sparkles size={15} />
              <span>
                This comparison uses the same illustrative salary, fee and eligibility benchmarks as the career directory.
                Your match score appears once you complete an assessment while signed in.
              </span>
            </div>

            <div className="surface-card" style={{ padding: '1.1rem 1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <strong>AI Comparison Summary</strong>
                  <p className="detail-muted" style={{ margin: '0.2rem 0 0' }}>
                    Compare advantages, challenges, education fit, and next steps grounded in AVENZA database records.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={aiCompare.loading}
                  onClick={() => aiCompare.run(slugs)}
                >
                  {aiCompare.loading ? <Loader2 size={14} className="spinning" /> : <Bot size={14} />}
                  <span>Summarize Comparison with AI</span>
                </button>
              </div>

              {(aiCompare.loading || aiCompare.error || aiCompare.data) && (
                <AiGuidancePanel
                  title="AI Career Comparison Summary"
                  mode={aiCompare.data?.mode}
                  model={aiCompare.data?.model}
                  notice={aiCompare.data?.notice}
                  disclaimer={aiCompare.data?.disclaimer}
                  loading={aiCompare.loading}
                  loadingText="Comparing advantages, challenges, and suitability…"
                  error={aiCompare.error}
                  onRetry={aiCompare.retry}
                  onClose={aiCompare.reset}
                >
                  {aiCompare.data?.summary && (
                    <>
                      <p className="ai-guidance-summary">{aiCompare.data.summary.overview}</p>
                      <div className="ai-guidance-cols">
                        {aiCompare.data.summary.careerComparisons.map((entry) => (
                          <div key={entry.slug} className="ai-guidance-box">
                            <h4>{entry.title}</h4>
                            <p style={{ margin: '0 0 0.45rem', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                              <strong>Suitability:</strong> {entry.suitability}
                            </p>
                            <p style={{ margin: '0 0 0.45rem', fontSize: '0.8rem' }}>
                              <strong>Education:</strong> {entry.educationRequirement}
                            </p>
                            <ul>
                              {entry.advantages.map((adv) => <li key={`adv-${adv}`}>Pro: {adv}</li>)}
                              {entry.challenges.map((ch) => <li key={`ch-${ch}`}>Challenge: {ch}</li>)}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <div className="ai-guidance-box">
                        <h4>Best Fit &amp; Suggested Next Steps</h4>
                        <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                          {aiCompare.data.summary.bestFitSummary}
                        </p>
                        <ul>
                          {aiCompare.data.summary.nextSteps.map((step) => <li key={step}>{step}</li>)}
                        </ul>
                      </div>
                    </>
                  )}
                </AiGuidancePanel>
              )}
            </div>
          </>
        )}
      </div>

      <Footer />
    </div>
  );
}
