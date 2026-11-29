/**
 * SnapFind — Product Grid Component
 * Manages rendering of product lists, quick-add triggers, and navigation clicks.
 */
import { createProductCardHTML } from './product-card.js';
import { cartService } from '../services/cart-service.js';
import { memoryService } from '../services/memory-service.js';
import { showToast } from './toast.js';

export class ProductGrid {
  /**
   * @param {HTMLElement} containerEl
   * @param {Object} [options]
   * @param {Function} [options.onProductClick]
   */
  constructor(containerEl, options = {}) {
    this.containerEl = containerEl;
    this.options = options;
    this.products = [];

    this.bindEvents();
  }

  bindEvents() {
    if (!this.containerEl) return;

    this.containerEl.addEventListener('click', (e) => {
      // 1. Quick Add Button
      const quickAddBtn = e.target.closest('[data-action="quick-add"]');
      if (quickAddBtn) {
        e.stopPropagation();
        e.preventDefault();
        const prodId = quickAddBtn.dataset.id;
        const product = this.products.find(p => p.id === prodId);
        if (product) {
          cartService.addItem(product, 1);
          showToast(`Added "${product.name}" to bag!`, 'success');
        }
        return;
      }

      // 2. Card Navigation Click
      const card = e.target.closest('.product-card');
      if (card) {
        const prodId = card.dataset.id;
        const product = this.products.find(p => p.id === prodId);
        if (this.options.onProductClick) {
          this.options.onProductClick(product);
        } else if (prodId) {
          const activeSearchId = memoryService.getActiveSearchId();
          const searchParam = activeSearchId ? `&searchId=${encodeURIComponent(activeSearchId)}` : '';
          const matchParam = product?.matchScore ? `&score=${product.matchScore}` : '';
          window.location.href = `product.html?id=${prodId}${matchParam}${searchParam}`;
        }
      }
    });

    // Keyboard accessibility for cards
    this.containerEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const card = e.target.closest('.product-card');
        if (card) {
          const prodId = card.dataset.id;
          const product = this.products.find(p => p.id === prodId);
          const activeSearchId = memoryService.getActiveSearchId();
          const searchParam = activeSearchId ? `&searchId=${encodeURIComponent(activeSearchId)}` : '';
          const matchParam = product?.matchScore ? `&score=${product.matchScore}` : '';
          window.location.href = `product.html?id=${prodId}${matchParam}${searchParam}`;
        }
      }
    });
  }

  /**
   * Render products into container
   * @param {Array} products
   */
  render(products = []) {
    this.products = products;
    if (!this.containerEl) return;

    if (products.length === 0) {
      this.containerEl.innerHTML = '';
      return;
    }

    this.containerEl.innerHTML = products.map(p => createProductCardHTML(p)).join('');
  }
}
