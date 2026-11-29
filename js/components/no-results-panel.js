/**
 * SnapFind — Intelligent No-Result & Alternative Recommendations Component
 * Renders structured diagnostic explanations, actionable filter adjustments,
 * and genuine catalog alternatives (segregating within-budget and above-budget items).
 */
import { createProductCardHTML } from './product-card.js';

export class NoResultsPanel {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.containerEl
   * @param {Object} options.recommendationData
   * @param {Function} options.onAdjustmentClick
   */
  constructor({ containerEl, recommendationData, onAdjustmentClick }) {
    this.containerEl = containerEl;
    this.data = recommendationData;
    this.onAdjustmentClick = onAdjustmentClick;

    this.render();
  }

  render() {
    if (!this.containerEl) return;
    const { diagnosticReason, relaxedWithinBudget, aboveBudgetAlternatives, actionableAdjustments } = this.data;

    let withinBudgetHTML = '';
    if (relaxedWithinBudget && relaxedWithinBudget.length > 0) {
      withinBudgetHTML = `
        <div class="alternative-section">
          <div class="alternative-section-header">
            <h3 class="alternative-section-title">
              <span>Similar Products Within Your Budget</span>
              <span class="alternative-section-badge badge-within-budget">In-Budget Alternative</span>
            </h3>
            <span style="font-size: 12px; color: var(--text-muted);">Matches your price ceiling</span>
          </div>
          <div class="product-grid" id="no-results-within-budget-grid">
            ${relaxedWithinBudget.map(p => createProductCardHTML(p)).join('')}
          </div>
        </div>
      `;
    }

    let aboveBudgetHTML = '';
    if (aboveBudgetAlternatives && aboveBudgetAlternatives.length > 0) {
      aboveBudgetHTML = `
        <div class="alternative-section">
          <div class="alternative-section-header">
            <h3 class="alternative-section-title">
              <span>Similar Options Above Your Budget</span>
              <span class="alternative-section-badge">Exceeds Budget Ceiling</span>
            </h3>
            <span style="font-size: 12px; color: var(--text-muted);">Matches your color/style criteria</span>
          </div>
          <div class="product-grid" id="no-results-above-budget-grid">
            ${aboveBudgetAlternatives.map(p => createProductCardHTML(p)).join('')}
          </div>
        </div>
      `;
    }

    this.containerEl.innerHTML = `
      <div class="no-results-panel">
        <div class="no-results-header">
          <div class="no-results-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              <line x1="8" y1="11" x2="14" y2="11"/>
            </svg>
          </div>
          <h2 class="no-results-title">No exact matches found</h2>
          <p class="no-results-reason">${diagnosticReason}</p>
        </div>

        ${actionableAdjustments && actionableAdjustments.length > 0 ? `
          <div class="no-results-actions-card">
            <div class="no-results-actions-title">Try adjusting your search:</div>
            <div class="no-results-buttons-wrap">
              ${actionableAdjustments.map(adj => `
                <button type="button" class="no-results-adj-btn" data-adj-id="${adj.id}">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    ${adj.type === 'remove' ? '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' : '<polyline points="20 6 9 17 4 12"/>'}
                  </svg>
                  <span>${adj.label}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${withinBudgetHTML}
        ${aboveBudgetHTML}
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    this.containerEl.querySelectorAll('.no-results-adj-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const adjId = btn.dataset.adjId;
        const adj = this.data.actionableAdjustments.find(a => a.id === adjId);
        if (adj && this.onAdjustmentClick) {
          this.onAdjustmentClick(adj);
        }
      });
    });
  }
}
