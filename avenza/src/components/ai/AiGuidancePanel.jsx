import { AlertCircle, Info, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import './AiGuidancePanel.css';

export default function AiGuidancePanel({
  title,
  mode = 'fallback',
  model = '',
  notice = '',
  disclaimer = '',
  loading = false,
  loadingText = 'Generating structured guidance…',
  error = '',
  onRetry,
  onClose,
  children,
}) {
  const isLive = mode === 'gemini';

  return (
    <section className="ai-guidance-panel" aria-live="polite">
      <div className="ai-guidance-head">
        <div className="ai-guidance-title-wrap">
          <span className={`ai-mode-badge ${isLive ? 'live' : 'fallback'}`}>
            <Sparkles size={12} />
            <span>{isLive ? `Gemini AI${model ? ` · ${model}` : ''}` : 'Grounded Fallback'}</span>
          </span>
          {title && <h3 className="ai-guidance-title">{title}</h3>}
        </div>
        {onClose && (
          <button
            type="button"
            className="catalog-icon-btn"
            onClick={onClose}
            aria-label="Close AI guidance"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {loading ? (
        <div className="ai-guidance-loading" role="status">
          <Loader2 size={16} className="spinning" />
          <span>{loadingText}</span>
        </div>
      ) : error ? (
        <div className="ai-guidance-error" role="alert">
          <div className="ai-guidance-error-msg">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              <RefreshCw size={13} />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {notice && (
            <p className="ai-guidance-notice">
              <Info size={14} />
              <span>{notice}</span>
            </p>
          )}
          <div className="ai-guidance-body">{children}</div>
          {disclaimer && (
            <p className="ai-guidance-disclaimer">{disclaimer}</p>
          )}
        </>
      )}
    </section>
  );
}
