/**
 * SnapFind — Formatting Utilities
 */

/**
 * Format a numeric amount into Nigerian Naira currency (₦)
 * @param {number} amount
 * @returns {string}
 */
export function formatNaira(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₦0';
  }
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0
  }).format(amount).replace('NGN', '₦').trim();
}

/**
 * Format a ratio/score (0..100) as a clean percentage string
 * @param {number} score
 * @returns {string}
 */
export function formatPercent(score) {
  if (score === undefined || score === null || isNaN(score)) {
    return '0%';
  }
  return `${Math.round(score)}%`;
}

/**
 * Truncate text with ellipsis if length exceeds max
 * @param {string} text
 * @param {number} max
 * @returns {string}
 */
export function truncateText(text, max = 80) {
  if (!text) return '';
  if (text.length <= max) return text;
  return text.substring(0, max) + '...';
}
