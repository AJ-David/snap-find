/**
 * SnapFind — Search Results Controller
 * Orchestrates AI analysis display, hybrid visual matching, dynamic filtering and sorting.
 */
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { ProductGrid } from '../components/product-grid.js';
import { FilterPanel } from '../components/filter-panel.js';
import { renderSkeletonGridHTML } from '../components/skeleton.js';
import { productService } from '../services/product-service.js';
import { hybridMatcher, extractClientVisualEmbedding } from '../services/search-service.js';
import { geminiService } from '../services/gemini-service.js';
import { initAIKeyModal } from '../components/ai-key-modal.js';
import { Storage } from '../utils/storage.js';
import {
  detectProductGroup,
  PRODUCT_GROUPS,
  GROUP_DISPLAY_NAMES
} from '../utils/taxonomy.js';

class ResultsPageController {
  constructor() {
    this.allRankedProducts = [];
    this.filteredProducts = [];
    this.currentSort = 'best_match';
    this.activeSearch = null;

    this.initDOM();
  }

  initDOM() {
    renderNavbar('explore');
    renderFooter();

    this.thumbnailWrap = document.getElementById('search-thumbnail-wrap');
    this.thumbnailImg = document.getElementById('search-summary-thumbnail');
    this.searchTitle = document.getElementById('search-title');
    this.searchSubtitle = document.getElementById('search-count-subtitle');
    this.aiPanel = document.getElementById('ai-analysis-panel');
    this.aiTagsContainer = document.getElementById('ai-tags-container');

    this.productGridEl = document.getElementById('product-grid');
    this.emptyStateEl = document.getElementById('results-empty-state');
    this.errorStateEl = document.getElementById('results-error-state');
    this.visibleCountText = document.getElementById('visible-count-text');
    this.sortSelect = document.getElementById('sort-select');

    this.productGrid = new ProductGrid(this.productGridEl);

    this.bindEvents();
    this.loadAndExecute();
  }

  bindEvents() {
    if (this.sortSelect) {
      this.sortSelect.addEventListener('change', (e) => {
        this.currentSort = e.target.value;
        this.applySortAndRender();
      });
    }

    const resetEmptyBtn = document.getElementById('btn-empty-reset');
    if (resetEmptyBtn && this.filterPanel) {
      resetEmptyBtn.addEventListener('click', () => {
        this.filterPanel.resetFilters();
      });
    }

    const retryBtn = document.getElementById('btn-retry-search');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        this.loadAndExecute();
      });
    }
  }

  async loadAndExecute() {
    // Show skeleton loaders
    this.errorStateEl.style.display = 'none';
    this.emptyStateEl.style.display = 'none';
    this.productGridEl.innerHTML = renderSkeletonGridHTML(6);

    try {
      this.activeSearch = Storage.getSession('snapfind_active_search');
      const catalog = await productService.getAllProducts();

      // Initialize Filter Panel
      if (!this.filterPanel) {
        this.filterPanel = new FilterPanel({
          sidebarEl: document.getElementById('filters-sidebar'),
          mobileModalEl: document.getElementById('mobile-filter-modal'),
          categories: productService.getCategories(),
          colors: productService.getColors(),
          materials: productService.getMaterials(),
          onFilterChange: (filters) => this.handleFilterChange(filters)
        });
      }

      if (this.activeSearch && this.activeSearch.imageUrl) {
        // Visual Search Mode
        await this.handleVisualSearch(catalog);
      } else {
        // Explore Catalog Mode
        this.handleExploreMode(catalog);
      }
    } catch (err) {
      console.error('[Results] Error during search pipeline:', err);
      this.productGridEl.innerHTML = '';
      this.errorStateEl.style.display = 'flex';
      const desc = document.getElementById('error-desc');
      if (desc) desc.textContent = err.message || 'Error processing visual search.';
    }
  }

  async handleVisualSearch(catalog) {
    const { imageUrl, queryName, detectedAttributes } = this.activeSearch;

    // Display image thumbnail
    this.thumbnailWrap.style.display = 'block';
    this.thumbnailImg.src = imageUrl;
    this.searchTitle.textContent = queryName ? `Matches for "${queryName}"` : 'AI Visual Search Results';
    this.searchSubtitle.textContent = 'Running multimodal computer vision analysis...';

    // 1. Multimodal visual embedding using unified 16-D feature vector
    const queryEmbedding = await extractClientVisualEmbedding(imageUrl);

    // 2. Multimodal AI Attribute Understanding via Gemini or Smart Vision
    let attributes = detectedAttributes;
    let aiSource = 'gemini';

    if (!attributes) {
      const aiResult = await geminiService.analyzeImage(imageUrl, queryName);
      attributes = aiResult.attributes;
      aiSource = aiResult.source;

      // Update session storage with detected characteristics
      Storage.setSession('snapfind_active_search', {
        ...this.activeSearch,
        detectedAttributes: attributes,
        aiSource
      });
    }

    // Render detected attribute tags
    this.renderAITags(attributes, aiSource);

    // 3. Hybrid Visual Matching Engine with strict semantic scoping
    this.allRankedProducts = hybridMatcher.rankProducts({
      queryEmbedding,
      detectedAttributes: attributes,
      catalog,
      enforceStrictGrouping: true
    });

    const detectedGroup = detectProductGroup(attributes?.productType, attributes?.category, attributes?.visualDescription);
    const groupName = GROUP_DISPLAY_NAMES[detectedGroup] || attributes?.productType || 'products';

    if (detectedGroup === PRODUCT_GROUPS.SHIRT && !queryName) {
      this.searchTitle.textContent = 'AI Visual Search — Shirts & Tops';
    }

    this.filteredProducts = [...this.allRankedProducts];
    this.searchSubtitle.textContent = `Found ${this.allRankedProducts.length} visually matched ${groupName.toLowerCase()} ranked by AI similarity score`;

    this.applySortAndRender();
  }

  handleExploreMode(catalog) {
    this.thumbnailWrap.style.display = 'none';
    this.aiPanel.style.display = 'none';
    this.searchTitle.textContent = 'Explore Full Catalog';
    this.searchSubtitle.textContent = `Browsing ${catalog.length} products across all 8 categories`;

    this.allRankedProducts = catalog.map(p => ({
      ...p,
      matchScore: null,
      matchExplanation: null
    }));

    this.filteredProducts = [...this.allRankedProducts];
    this.applySortAndRender();
  }

  renderAITags(attrs, aiSource = 'gemini') {
    if (!attrs) {
      this.aiPanel.style.display = 'none';
      return;
    }

    this.aiPanel.style.display = 'flex';
    const tags = [];

    // Engine badge
    const isGemini = aiSource === 'gemini';
    const modelBadge = isGemini
      ? `<span class="ai-tag" style="background: var(--accent-light); color: var(--accent-primary); border-color: rgba(37, 99, 235, 0.2);"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg> <strong>Gemini 1.5 Vision</strong></span>`
      : `<span class="ai-tag" style="background: #FEF3C7; color: #B45309; border-color: #FDE68A; cursor: pointer;" id="ai-connect-pill" title="Click to connect Gemini API Key">⚡ Smart Vision Engine • <span style="text-decoration: underline;">Connect Gemini Key</span></span>`;

    tags.push(modelBadge);

    if (attrs.category) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Category:</span> <strong>${attrs.category}</strong></span>`);
    }
    if (attrs.productType) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Type:</span> <strong>${attrs.productType}</strong></span>`);
    }
    if (attrs.colors && attrs.colors.length) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Colors:</span> <strong>${attrs.colors.join(', ')}</strong></span>`);
    }
    if (attrs.style) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Style:</span> <strong>${attrs.style}</strong></span>`);
    }
    if (attrs.material) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Material:</span> <strong>${attrs.material}</strong></span>`);
    }
    if (attrs.pattern) {
      tags.push(`<span class="ai-tag"><span class="ai-tag-key">Pattern:</span> <strong>${attrs.pattern}</strong></span>`);
    }

    this.aiTagsContainer.innerHTML = tags.join('');

    // Connect pill opens AI modal
    const connectPill = this.aiTagsContainer.querySelector('#ai-connect-pill');
    if (connectPill) {
      connectPill.addEventListener('click', () => {
        initAIKeyModal().open();
      });
    }
  }

  handleFilterChange(filters) {
    this.filteredProducts = this.allRankedProducts.filter(product => {
      // Category filter
      if (filters.categories && filters.categories.length > 0) {
        if (!filters.categories.includes(product.category)) return false;
      }

      // Min Match Score filter
      if (filters.minScore > 0 && product.matchScore !== null) {
        if (product.matchScore < filters.minScore) return false;
      }

      // Price filter
      if (product.price > filters.maxPrice) {
        return false;
      }

      // Colors filter
      if (filters.colors && filters.colors.length > 0) {
        const hasColor = product.colors && product.colors.some(c => filters.colors.includes(c));
        if (!hasColor) return false;
      }

      // Material filter
      if (filters.materials && filters.materials.length > 0) {
        if (!filters.materials.includes(product.material)) return false;
      }

      return true;
    });

    this.applySortAndRender();
  }

  applySortAndRender() {
    const list = [...this.filteredProducts];

    if (this.currentSort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (this.currentSort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      // Best Match
      list.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }

    if (list.length === 0) {
      this.productGridEl.innerHTML = '';
      this.emptyStateEl.style.display = 'flex';
      this.visibleCountText.textContent = 'No matching products';
    } else {
      this.emptyStateEl.style.display = 'none';
      this.productGrid.render(list);
      this.visibleCountText.textContent = `Showing ${list.length} of ${this.allRankedProducts.length} items`;
    }
  }
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ResultsPageController());
} else {
  new ResultsPageController();
}
