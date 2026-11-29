/**
 * SnapFind — Skeleton Loader Component
 * Renders animated shimmer cards while AI search or products load.
 */

/**
 * Returns HTML string of skeleton product cards
 * @param {number} count
 * @returns {string}
 */
export function renderSkeletonGridHTML(count = 6) {
  return Array.from({ length: count }, () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton skeleton-card-img"></div>
      <div class="skeleton-card-content">
        <div class="skeleton skeleton-text short"></div>
        <div class="skeleton skeleton-text long"></div>
        <div class="skeleton skeleton-text medium" style="margin-top: 8px;"></div>
      </div>
    </div>
  `).join('');
}
