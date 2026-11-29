/**
 * SnapFind — Filter Panel Component
 * Multi-facet filtering: Category, Color, Price Range, Material, Min Match Score.
 */
import { formatNaira } from '../utils/formatters.js';

export class FilterPanel {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.sidebarEl
   * @param {HTMLElement} options.mobileModalEl
   * @param {Array<string>} options.categories
   * @param {Array<string>} options.colors
   * @param {Array<string>} options.materials
   * @param {Function} options.onFilterChange
   */
  constructor({
    sidebarEl,
    mobileModalEl,
    categories = [],
    colors = [],
    materials = [],
    onFilterChange
  }) {
    this.sidebarEl = sidebarEl;
    this.mobileModalEl = mobileModalEl;
    this.categories = categories;
    this.colors = colors;
    this.materials = materials;
    this.onFilterChange = onFilterChange;

    this.state = {
      categories: new Set(),
      minScore: 0,
      maxPrice: 600000,
      selectedColors: new Set(),
      materials: new Set()
    };

    this.initSidebarDOM();
    this.bindEvents();
  }

  initSidebarDOM() {
    if (!this.sidebarEl) return;

    // Categories
    const catList = this.sidebarEl.querySelector('#filter-categories-list');
    if (catList) {
      catList.innerHTML = this.categories.map(cat => `
        <li>
          <label class="filter-option-label">
            <input type="checkbox" class="filter-checkbox" value="${cat}" data-filter="category" />
            <span>${cat}</span>
          </label>
        </li>
      `).join('');
    }

    // Colors
    const colorList = this.sidebarEl.querySelector('#filter-colors-list');
    if (colorList) {
      const colorHexMap = {
        'White': '#FFFFFF',
        'Black': '#111827',
        'Beige': '#E6D7B9',
        'Grey': '#9CA3AF',
        'Heather Grey': '#D1D5DB',
        'Slate Grey': '#64748B',
        'Pastel Grey': '#E2E8F0',
        'Charcoal': '#374151',
        'Red': '#EF4444',
        'Brown': '#78350F',
        'Tan': '#D97706',
        'Cognac Brown': '#92400E',
        'Warm Brown': '#B45309',
        'Earthy Brown': '#78350F',
        'Oak Wood': '#B45309',
        'Gold': '#F59E0B',
        'Silver': '#CBD5E1',
        'Navy Blue': '#1E3A8A',
        'Teal': '#0D9488',
        'Green': '#10B981',
        'Olive Green': '#4D7C0F',
        'Amber': '#D97706',
        'Cream': '#FEF3C7',
        'Off-White': '#F8FAFC',
        'Sand': '#FDE68A',
        'Oatmeal': '#F3E8FF',
        'Clear': '#F1F5F9',
        'Soft Pink': '#FBCFE8',
        'Frosted White': '#E0E7FF'
      };

      colorList.innerHTML = this.colors.slice(0, 14).map(color => {
        const hex = colorHexMap[color] || '#9CA3AF';
        const isLight = hex === '#FFFFFF' || hex.includes('White') || hex.includes('Cream');
        return `
          <button type="button" class="color-dot-btn" data-color="${color}" title="${color}" style="background-color: ${hex}; ${isLight ? 'border: 1px solid #D1D5DB;' : ''}"></button>
        `;
      }).join('');
    }

    // Materials
    const matList = this.sidebarEl.querySelector('#filter-materials-list');
    if (matList) {
      matList.innerHTML = this.materials.slice(0, 6).map(mat => `
        <li>
          <label class="filter-option-label">
            <input type="checkbox" class="filter-checkbox" value="${mat}" data-filter="material" />
            <span>${mat}</span>
          </label>
        </li>
      `).join('');
    }
  }

  bindEvents() {
    if (!this.sidebarEl) return;

    // Reset button
    const resetBtn = this.sidebarEl.querySelector('#btn-reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetFilters());
    }

    // Min score slider
    const scoreSlider = this.sidebarEl.querySelector('#min-score-slider');
    const scoreLabel = this.sidebarEl.querySelector('#min-score-label');
    if (scoreSlider) {
      scoreSlider.addEventListener('input', (e) => {
        this.state.minScore = Number(e.target.value) || 0;
        if (scoreLabel) scoreLabel.textContent = `${this.state.minScore}%`;
        this.emitChange();
      });
    }

    // Price slider
    const priceSlider = this.sidebarEl.querySelector('#price-slider');
    const priceLabel = this.sidebarEl.querySelector('#price-range-label');
    if (priceSlider) {
      priceSlider.addEventListener('input', (e) => {
        this.state.maxPrice = Number(e.target.value) || 600000;
        if (priceLabel) priceLabel.textContent = formatNaira(this.state.maxPrice);
        this.emitChange();
      });
    }

    // Checkboxes (Category & Material)
    this.sidebarEl.addEventListener('change', (e) => {
      const cb = e.target.closest('input[type="checkbox"]');
      if (!cb) return;

      const type = cb.dataset.filter;
      const val = cb.value;

      if (type === 'category') {
        if (cb.checked) this.state.categories.add(val);
        else this.state.categories.delete(val);
      } else if (type === 'material') {
        if (cb.checked) this.state.materials.add(val);
        else this.state.materials.delete(val);
      }

      this.emitChange();
    });

    // Color dot buttons
    const colorContainer = this.sidebarEl.querySelector('#filter-colors-list');
    if (colorContainer) {
      colorContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.color-dot-btn');
        if (!btn) return;

        const color = btn.dataset.color;
        if (this.state.selectedColors.has(color)) {
          this.state.selectedColors.delete(color);
          btn.classList.remove('active');
        } else {
          this.state.selectedColors.add(color);
          btn.classList.add('active');
        }

        this.emitChange();
      });
    }

    // Mobile Filter Drawer Toggle
    const mobileOpenBtn = document.getElementById('mobile-filter-open-btn');
    const mobileCloseBtn = document.getElementById('mobile-filter-close');
    const mobileApplyBtn = document.getElementById('mobile-filter-apply');
    const mobileResetBtn = document.getElementById('mobile-filter-reset');

    if (mobileOpenBtn && this.mobileModalEl) {
      mobileOpenBtn.addEventListener('click', () => {
        this.syncMobileDrawer();
        this.mobileModalEl.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    }

    if (mobileCloseBtn && this.mobileModalEl) {
      mobileCloseBtn.addEventListener('click', () => {
        this.mobileModalEl.classList.remove('is-open');
        document.body.style.overflow = '';
      });
    }

    if (mobileApplyBtn && this.mobileModalEl) {
      mobileApplyBtn.addEventListener('click', () => {
        this.mobileModalEl.classList.remove('is-open');
        document.body.style.overflow = '';
      });
    }

    if (mobileResetBtn) {
      mobileResetBtn.addEventListener('click', () => {
        this.resetFilters();
        this.syncMobileDrawer();
      });
    }
  }

  syncMobileDrawer() {
    const mobileBody = document.getElementById('mobile-filter-body');
    if (!mobileBody || !this.sidebarEl) return;

    // Clone sidebar contents into mobile modal body
    mobileBody.innerHTML = '';
    const clone = this.sidebarEl.cloneNode(true);
    clone.style.display = 'block';
    clone.id = 'mobile-sidebar-inner';
    mobileBody.appendChild(clone);

    // Re-bind change listeners on the mobile clone
    clone.addEventListener('change', (e) => {
      const cb = e.target.closest('input[type="checkbox"]');
      if (!cb) return;

      const type = cb.dataset.filter;
      const val = cb.value;

      if (type === 'category') {
        if (cb.checked) this.state.categories.add(val);
        else this.state.categories.delete(val);
      } else if (type === 'material') {
        if (cb.checked) this.state.materials.add(val);
        else this.state.materials.delete(val);
      }

      // Sync back to desktop
      this.syncInputsToState();
      this.emitChange();
    });

    const mSlider = clone.querySelector('#min-score-slider');
    const mLabel = clone.querySelector('#min-score-label');
    if (mSlider) {
      mSlider.value = this.state.minScore;
      if (mLabel) mLabel.textContent = `${this.state.minScore}%`;
      mSlider.addEventListener('input', (e) => {
        this.state.minScore = Number(e.target.value) || 0;
        if (mLabel) mLabel.textContent = `${this.state.minScore}%`;
        this.syncInputsToState();
        this.emitChange();
      });
    }
  }

  syncInputsToState() {
    if (!this.sidebarEl) return;

    // Checkboxes
    this.sidebarEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      const type = cb.dataset.filter;
      const val = cb.value;
      if (type === 'category') cb.checked = this.state.categories.has(val);
      if (type === 'material') cb.checked = this.state.materials.has(val);
    });

    // Slider
    const scoreSlider = this.sidebarEl.querySelector('#min-score-slider');
    const scoreLabel = this.sidebarEl.querySelector('#min-score-label');
    if (scoreSlider) {
      scoreSlider.value = this.state.minScore;
      if (scoreLabel) scoreLabel.textContent = `${this.state.minScore}%`;
    }

    const priceSlider = this.sidebarEl.querySelector('#price-slider');
    const priceLabel = this.sidebarEl.querySelector('#price-range-label');
    if (priceSlider) {
      priceSlider.value = this.state.maxPrice;
      if (priceLabel) priceLabel.textContent = formatNaira(this.state.maxPrice);
    }
  }

  /**
   * Programmatically sets filter state and updates UI elements
   * @param {Object} filters
   * @param {boolean} emit
   */
  setFilters(filters = {}, emit = false) {
    if (filters.categories) {
      this.state.categories = new Set(Array.isArray(filters.categories) ? filters.categories : [filters.categories].filter(Boolean));
    }
    if (filters.category) {
      this.state.categories = new Set([filters.category]);
    }
    if (filters.colors) {
      this.state.selectedColors = new Set(Array.isArray(filters.colors) ? filters.colors : []);
    }
    if (filters.materials) {
      this.state.materials = new Set(Array.isArray(filters.materials) ? filters.materials : []);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
      this.state.maxPrice = Number(filters.maxPrice);
    }
    if (filters.minScore !== undefined && filters.minScore !== null) {
      this.state.minScore = Number(filters.minScore);
    }

    this.syncInputsToState();

    if (this.sidebarEl) {
      this.sidebarEl.querySelectorAll('.color-dot-btn').forEach(btn => {
        const color = btn.dataset.color;
        if (this.state.selectedColors.has(color)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    if (emit) {
      this.emitChange();
    }
  }

  resetFilters() {
    this.state.categories.clear();
    this.state.minScore = 0;
    this.state.maxPrice = 600000;
    this.state.selectedColors.clear();
    this.state.materials.clear();

    if (this.sidebarEl) {
      this.sidebarEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
      });

      this.sidebarEl.querySelectorAll('.color-dot-btn').forEach(btn => {
        btn.classList.remove('active');
      });

      const scoreSlider = this.sidebarEl.querySelector('#min-score-slider');
      const scoreLabel = this.sidebarEl.querySelector('#min-score-label');
      if (scoreSlider) {
        scoreSlider.value = 0;
        if (scoreLabel) scoreLabel.textContent = '0%';
      }

      const priceSlider = this.sidebarEl.querySelector('#price-slider');
      const priceLabel = this.sidebarEl.querySelector('#price-range-label');
      if (priceSlider) {
        priceSlider.value = 600000;
        if (priceLabel) priceLabel.textContent = formatNaira(600000);
      }
    }

    this.emitChange();
  }

  emitChange() {
    if (this.onFilterChange) {
      this.onFilterChange({
        categories: Array.from(this.state.categories),
        minScore: this.state.minScore,
        maxPrice: this.state.maxPrice,
        colors: Array.from(this.state.selectedColors),
        materials: Array.from(this.state.materials)
      });
    }
  }
}
