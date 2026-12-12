import { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { fetchCareerInsight } from '../../services/insightService';

const FALLBACK_QUOTES = [
  {
    quote: 'The future depends on what you do today.',
    author: 'Mahatma Gandhi',
  },
  {
    quote: 'Choose a job you love, and you will never have to work a day in your life.',
    author: 'Confucius',
  },
  {
    quote: "Opportunities don't happen. You create them.",
    author: 'Chris Grosser',
  },
  {
    quote: 'The only way to do great work is to love what you do.',
    author: 'Steve Jobs',
  },
];

export default function CareerInsight() {
  const [request, setRequest] = useState(0);
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadInsight() {
      try {
        const result = await fetchCareerInsight(controller.signal);
        if (!controller.signal.aborted) {
          setInsight(result ?? FALLBACK_QUOTES[request % FALLBACK_QUOTES.length]);
          setError(result ? '' : 'No live quote was returned. Showing an offline quote.');
        }
      } catch {
        if (!controller.signal.aborted) {
          setInsight(FALLBACK_QUOTES[request % FALLBACK_QUOTES.length]);
          setError('Live quotes are unavailable. Showing an offline quote.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadInsight();
    return () => controller.abort();
  }, [request]);

  const handleRefresh = () => {
    if (loading) return;
    setLoading(true);
    setError('');
    setRequest((previous) => previous + 1);
  };

  return (
    <section className="career-insight-card surface-card" aria-label="Daily Career Inspiration">
      <div className="career-insight-header">
        <div className="career-insight-title-group">
          <span className="insight-icon-badge">
            <Sparkles size={15} />
          </span>
          <div>
            <span className="pane-tag">Daily Signal</span>
            <h3 className="career-insight-title">Career Inspiration</h3>
          </div>
        </div>

        <button
          className="career-insight-refresh"
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          title="Get new insight"
          aria-label="Refresh insight"
        >
          <RefreshCw size={14} className={loading ? 'spinning' : ''} />
          <span>{loading ? 'Fetching...' : 'New Quote'}</span>
        </button>
      </div>

      <div className="career-insight-content" aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className="career-insight-loading">
            <div className="insight-spinner" />
            <span>Loading career inspiration...</span>
          </div>
        )}

        {!loading && error && (
          <div className="career-insight-error">
            <AlertCircle size={15} className="error-icon" />
            <span>{error}</span>
            <button
              className="insight-retry-btn"
              type="button"
              onClick={handleRefresh}
              disabled={loading}
            >
              Retry Live
            </button>
          </div>
        )}

        {!loading && insight && (
          <div className="career-insight-quote-box">
            <blockquote className="career-insight-quote">
              &ldquo;{insight.quote}&rdquo;
            </blockquote>
            <p className="career-insight-author">&mdash; {insight.author}</p>
          </div>
        )}
      </div>
    </section>
  );
}
