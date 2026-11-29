/**
 * SnapFind — Match Badge Component
 * Formats match percentage with visual score-tier badges.
 */
import { formatPercent } from '../utils/formatters.js';

/**
 * Creates HTML string for a match score badge
 * @param {number} score 0 to 100
 * @param {boolean} showIcon
 * @returns {string}
 */
export function createMatchBadgeHTML(score, showIcon = true) {
  if (score === undefined || score === null) return '';

  const numScore = Math.round(Number(score) || 0);
  let tierClass = 'moderate-match';
  let tierLabel = 'Match';

  if (numScore >= 85) {
    tierClass = 'high-match';
    tierLabel = 'Great Match';
  } else if (numScore >= 70) {
    tierClass = 'medium-match';
    tierLabel = 'Match';
  }

  const iconSvg = showIcon
    ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
    : '';

  return `
    <span class="match-badge ${tierClass}" title="${numScore}% AI Visual Match">
      ${iconSvg}
      <span>${formatPercent(numScore)}</span>
    </span>
  `;
}
