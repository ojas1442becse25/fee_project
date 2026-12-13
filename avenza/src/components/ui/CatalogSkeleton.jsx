export default function CatalogSkeleton({ count = 6, variant = 'cards' }) {
  const items = Array.from({ length: count }, (_, index) => index);

  if (variant === 'rows') {
    return (
      <div className="skeleton-row-list" role="status" aria-label="Loading content">
        {items.map((idx) => (
          <div key={idx} className="skeleton-row-card surface-card">
            <div className="skeleton-line skeleton-short" />
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-line skeleton-medium" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="catalog-grid" role="status" aria-label="Loading items">
      {items.map((idx) => (
        <div key={idx} className="catalog-card surface-card skeleton-card">
          <div className="skeleton-row-head">
            <span className="skeleton-pill" />
            <span className="skeleton-line skeleton-tiny" />
          </div>
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-medium" />
          <div className="skeleton-chip-row">
            <span className="skeleton-pill" />
            <span className="skeleton-pill" />
            <span className="skeleton-pill" />
          </div>
        </div>
      ))}
    </div>
  );
}
