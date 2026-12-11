import '../styles/skeleton.css';

const SkeletonBlock = ({ className = '' }) => (
  <span className={`skeleton-block ${className}`} aria-hidden="true" />
);

export const ProductGridSkeleton = ({ count = 4 }) => (
  <div className="product-grid skeleton-grid" role="status" aria-label="Loading products" aria-busy="true">
    {Array.from({ length: count }, (_, index) => (
      <div className="product-card skeleton-product-card" key={index} aria-hidden="true">
        <SkeletonBlock className="skeleton-product-image" />
        <div className="product-info">
          <SkeletonBlock className="skeleton-line skeleton-product-name" />
          <SkeletonBlock className="skeleton-price" />
          <SkeletonBlock className="skeleton-button" />
        </div>
      </div>
    ))}
  </div>
);

export const ProductDetailSkeleton = () => (
  <div className="product-detail-wrapper" role="status" aria-label="Loading product details" aria-busy="true">
    <SkeletonBlock className="skeleton-line skeleton-breadcrumb" />
    <div className="product-detail skeleton-detail-layout" aria-hidden="true">
      <SkeletonBlock className="skeleton-detail-photo" />
      <div className="skeleton-detail-content">
        <SkeletonBlock className="skeleton-line skeleton-detail-title" />
        <SkeletonBlock className="skeleton-line skeleton-detail-price" />
        <SkeletonBlock className="skeleton-line" />
        <SkeletonBlock className="skeleton-line" />
        <SkeletonBlock className="skeleton-line skeleton-detail-short-line" />
        <SkeletonBlock className="skeleton-button skeleton-detail-action" />
      </div>
    </div>
  </div>
);

export const OrderListSkeleton = ({ count = 3 }) => (
  <div className="skeleton-order-list" role="status" aria-label="Loading orders" aria-busy="true">
    {Array.from({ length: count }, (_, index) => (
      <div className="skeleton-order-card" key={index} aria-hidden="true">
        <div className="skeleton-order-details">
          <SkeletonBlock className="skeleton-line" />
          <SkeletonBlock className="skeleton-line" />
          <SkeletonBlock className="skeleton-line skeleton-order-short-line" />
        </div>
        <SkeletonBlock className="skeleton-order-badge" />
      </div>
    ))}
  </div>
);

export const TableSkeletonRows = ({ columns, rows = 5 }) => (
  <>
    {Array.from({ length: rows }, (_, rowIndex) => (
      <tr className="skeleton-table-row" key={rowIndex} aria-hidden="true">
        {Array.from({ length: columns }, (_, columnIndex) => (
          <td key={columnIndex}>
            <SkeletonBlock className="skeleton-table-cell" />
          </td>
        ))}
      </tr>
    ))}
  </>
);

export const DashboardSkeleton = () => (
  <div className="skeleton-dashboard-grid" role="status" aria-label="Loading dashboard metrics" aria-busy="true">
    {Array.from({ length: 4 }, (_, index) => (
      <div className="skeleton-stat-card" key={index} aria-hidden="true">
        <SkeletonBlock className="skeleton-line skeleton-stat-label" />
        <SkeletonBlock className="skeleton-stat-value" />
      </div>
    ))}
  </div>
);

export const EditProductSkeleton = () => (
  <div className="admin-product-shell skeleton-edit-product" role="status" aria-label="Loading product form" aria-busy="true">
    <SkeletonBlock className="skeleton-line skeleton-edit-title" />
    <SkeletonBlock className="skeleton-form-field" />
    <SkeletonBlock className="skeleton-form-field skeleton-form-description" />
    <SkeletonBlock className="skeleton-form-field" />
    <SkeletonBlock className="skeleton-form-field" />
    <SkeletonBlock className="skeleton-form-field" />
    <SkeletonBlock className="skeleton-form-button" />
  </div>
);
