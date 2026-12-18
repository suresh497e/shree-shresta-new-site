// Loading state from Vl (ProductPage).
const Line = ({ width }: { width?: string }) => <div className="product-skeleton-line" style={{ width }} />;

export function ProductSkeleton() {
  return (
    <div className="product-page-container product-skeleton" aria-busy="true">
      <span className="visually-hidden">Loading product…</span>
      <div className="product-page-breadcrumb" aria-hidden="true">
        <Line width="70%" />
        <div className="product-skeleton-line product-skeleton-narrow-only" style={{ width: "45%" }} />
      </div>
      <div className="product-page-layout" aria-hidden="true">
        <div className="product-page-image-col">
          <div className="product-page-image-wrapper">
            <div className="product-skeleton-image" />
          </div>
        </div>
        <div className="product-page-info-col">
          <div className="product-category product-page-category">
            <Line width="40%" />
          </div>
          <div className="product-page-title">
            <Line width="90%" />
            <Line width="55%" />
          </div>
          <div className="product-page-desc">
            <Line />
            <Line />
            <Line />
            <Line width="60%" />
          </div>
          <div className="product-page-variants">
            <div className="product-page-variant-row product-skeleton-variant" />
            <div className="product-page-variant-row product-skeleton-variant" />
          </div>
        </div>
      </div>
    </div>
  );
}
