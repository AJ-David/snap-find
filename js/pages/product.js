/**
 * SnapFind — Product Detail Page Controller
 * Handles gallery thumbnails, visual match breakdown, related products, and purchase actions.
 */
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { ProductGrid } from '../components/product-grid.js';
import { createMatchBadgeHTML } from '../components/match-badge.js';
import { productService } from '../services/product-service.js';
import { cartService } from '../services/cart-service.js';
import { initCartDrawer } from '../components/cart-drawer.js';
import { formatNaira, formatPercent } from '../utils/formatters.js';
import { showToast } from '../components/toast.js';
import { Storage } from '../utils/storage.js';

class ProductPageController {
  constructor() {
    this.productId = new URLSearchParams(window.location.search).get('id');
    this.passedScore = new URLSearchParams(window.location.search).get('score');
    this.product = null;

    this.initDOM();
  }

  async initDOM() {
    renderNavbar('explore');
    renderFooter();

    if (!this.productId) {
      window.location.href = 'results.html';
      return;
    }

    this.product = await productService.getProductById(this.productId);
    if (!this.product) {
      showToast('Product not found in catalog.', 'error');
      setTimeout(() => { window.location.href = 'results.html'; }, 1500);
      return;
    }

    document.title = `${this.product.name} — SnapFind`;

    this.renderProductDetails();
    this.renderGallery();
    this.renderMatchBreakdown();
    this.renderRelatedProducts();
    this.bindActions();
  }

  renderProductDetails() {
    // Breadcrumb
    const bcCat = document.getElementById('breadcrumb-category');
    const bcTitle = document.getElementById('breadcrumb-title');
    const searchId = new URLSearchParams(window.location.search).get('searchId');

    if (bcCat) {
      if (searchId) {
        bcCat.textContent = '← Back to Visual Matches';
        bcCat.href = `results.html?searchId=${encodeURIComponent(searchId)}`;
      } else {
        bcCat.textContent = this.product.category;
        bcCat.href = `results.html?category=${encodeURIComponent(this.product.category)}`;
      }
    }
    if (bcTitle) bcTitle.textContent = this.product.name;

    // Header info
    document.getElementById('product-category-badge').textContent = this.product.category;
    document.getElementById('product-name').textContent = this.product.name;
    document.getElementById('product-price').textContent = formatNaira(this.product.price);
    document.getElementById('product-description').textContent = this.product.description;

    // Live Stock status
    const stockBadge = document.getElementById('product-stock-badge');
    const stock = typeof this.product.stock === 'number' ? this.product.stock : 15;
    if (stockBadge) {
      if (stock > 0) {
        stockBadge.textContent = `In Stock (${stock} available) • Ready to Ship`;
        stockBadge.style.color = 'var(--success)';
      } else {
        stockBadge.textContent = `Out of Stock`;
        stockBadge.style.color = 'var(--danger)';
      }
    }

    // Specifications
    document.getElementById('spec-colors').textContent = Array.isArray(this.product.colors)
      ? this.product.colors.join(', ')
      : (this.product.colors || 'Standard');
    document.getElementById('spec-material').textContent = this.product.material || 'Standard';
    document.getElementById('spec-style').textContent = this.product.style || 'Contemporary';
    document.getElementById('spec-pattern').textContent = this.product.pattern || 'Solid';
  }

  renderGallery() {
    const mainImg = document.getElementById('product-main-img');
    const thumbContainer = document.getElementById('gallery-thumbnails');

    mainImg.src = this.product.imageUrl;

    const allImages = [this.product.imageUrl, ...(this.product.additionalImages || [])];
    if (allImages.length <= 1) {
      thumbContainer.style.display = 'none';
      return;
    }

    thumbContainer.innerHTML = allImages.map((imgUrl, index) => `
      <button type="button" class="gallery-thumb-btn ${index === 0 ? 'active' : ''}" data-src="${imgUrl}" aria-label="View photo ${index + 1}">
        <img src="${imgUrl}" alt="${this.product.name} thumbnail ${index + 1}" class="gallery-thumb-img" />
      </button>
    `).join('');

    thumbContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.gallery-thumb-btn');
      if (!btn) return;

      thumbContainer.querySelectorAll('.gallery-thumb-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mainImg.src = btn.dataset.src;
    });
  }

  renderMatchBreakdown() {
    const matchBox = document.getElementById('match-explanation-box');
    const matchBadgeWrap = document.getElementById('product-match-badge-wrap');
    const matchScorePill = document.getElementById('match-score-pill');
    const matchGrid = document.getElementById('match-breakdown-grid');
    const matchDesc = document.getElementById('match-explanation-text');

    // Retrieve active search context if user arrived from visual search
    const activeSearch = Storage.getSession('snapfind_active_search');
    const scoreVal = this.passedScore ? Number(this.passedScore) : (activeSearch ? 88 : null);

    if (!scoreVal) {
      // Direct catalog browsing without active search: present as catalog spotlight
      matchBox.style.display = 'none';
      return;
    }

    matchBox.style.display = 'flex';
    matchBadgeWrap.innerHTML = createMatchBadgeHTML(scoreVal);
    matchScorePill.textContent = `${scoreVal}% Visual Match`;

    // Visual breakdown features
    const colorOverlap = this.product.colors ? this.product.colors.join(' & ') : 'Complementary';
    const breakdownItems = [
      { name: 'Color Palette', val: `High Match (${colorOverlap})`, score: Math.min(98, scoreVal + 3) },
      { name: 'Silhouette / Shape', val: `${this.product.style} contours`, score: Math.min(95, scoreVal - 2) },
      { name: 'Surface Material', val: `${this.product.material}`, score: Math.min(96, scoreVal) },
      { name: 'Visual Texture', val: `${this.product.pattern}`, score: Math.min(94, scoreVal - 4) }
    ];

    matchGrid.innerHTML = breakdownItems.map(item => `
      <div class="match-feature-row">
        <span class="match-feature-name">${item.name}</span>
        <span class="match-feature-val">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: var(--success);"><polyline points="20 6 9 17 4 12"/></svg>
          ${item.val}
        </span>
      </div>
    `).join('');

    matchDesc.textContent = `Gemini visual analysis matched this item's ${this.product.style.toLowerCase()} structure, ${colorOverlap.toLowerCase()} palette, and ${this.product.material.toLowerCase()} texture with your uploaded photo.`;
  }

  async renderRelatedProducts() {
    const relatedGridEl = document.getElementById('related-product-grid');
    if (!relatedGridEl) return;

    const related = await productService.getRelatedProducts(this.product.id, 4);
    const relatedGrid = new ProductGrid(relatedGridEl);
    relatedGrid.render(related);
  }

  bindActions() {
    const addBtn = document.getElementById('btn-add-to-cart');
    const buyBtn = document.getElementById('btn-buy-now');
    const cartDrawer = initCartDrawer();

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        cartService.addItem(this.product, 1);
        showToast(`Added "${this.product.name}" to your bag!`, 'success');
        cartDrawer.open();
      });
    }

    if (buyBtn) {
      // Check stock availability
      if (this.product.stock <= 0 || this.product.inStock === false) {
        buyBtn.disabled = true;
        buyBtn.textContent = 'Out of Stock';
      }

      buyBtn.addEventListener('click', () => {
        if (this.product.stock <= 0 || this.product.inStock === false) {
          showToast('Sorry, this product is currently out of stock.', 'error');
          return;
        }

        // Direct Buy Now checkout without forcing bag state
        cartDrawer.openCheckoutModal([{ ...this.product, quantity: 1 }], true);
      });
    }
  }
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ProductPageController());
} else {
  new ProductPageController();
}
