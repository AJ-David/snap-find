/**
 * SnapFind — Product Card Component
 * Clickable product card with image, match badge, Nigerian Naira price, and quick-add button.
 */
import { formatNaira } from '../utils/formatters.js';
import { createMatchBadgeHTML } from './match-badge.js';

/**
 * Creates HTML string for a product card
 * @param {Object} product
 * @returns {string}
 */
export function createProductCardHTML(product) {
  if (!product) return '';

  const badgeHtml = product.matchScore
    ? `<div class="product-card-badge-wrap">${createMatchBadgeHTML(product.matchScore)}</div>`
    : '';

  const reasonHtml = product.matchExplanation
    ? `<div class="product-card-reason" title="${product.matchExplanation}">${product.matchExplanation}</div>`
    : '';

  return `
    <article class="product-card" data-id="${product.id}" tabindex="0" role="link" aria-label="${product.name}">
      <div class="product-card-img-wrap">
        ${badgeHtml}
        <img src="${product.imageUrl}" alt="${product.name}" class="product-card-img" loading="lazy" />
        <button type="button" class="product-card-quick-add" data-action="quick-add" data-id="${product.id}" aria-label="Add ${product.name} to bag" title="Add to bag">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>

      <div class="product-card-content">
        <span class="product-card-category">${product.category || 'Product'}</span>
        <h3 class="product-card-title">${product.name}</h3>
        ${reasonHtml}
        <div class="product-card-price">${formatNaira(product.price)}</div>
      </div>
    </article>
  `;
}
