/**
 * SnapFind — Search Results Controller (Phase 2)
 * Orchestrates multimodal visual discovery, persistent conversation memory,
 * inline conversational AI refinement, dynamic faceted filtering, and intelligent no-result handling.
 */
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { ProductGrid } from '../components/product-grid.js';
import { FilterPanel } from '../components/filter-panel.js';
import { ChatRefinement } from '../components/chat-refinement.js';
import { NoResultsPanel } from '../components/no-results-panel.js';
import { renderSkeletonGridHTML } from '../components/skeleton.js';
import { productService } from '../services/product-service.js';
import { hybridMatcher, extractClientVisualEmbedding } from '../services/search-service.js';
import { geminiService } from '../services/gemini-service.js';
import { memoryService } from '../services/memory-service.js';
import { refinementService } from '../services/refinement-service.js';
import { recommendationService } from '../services/recommendation-service.js';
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
    this.currentFilters = {};
    this.activeSearch = null;
    this.searchId = null;
    this.detectedAttributes = null;
    this.queryEmbedding = null;
    this.chatRefinement = null;
    this.aiSource = 'gemini';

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

    this.chatMountEl = document.getElementById('chat-refinement-mount');
    this.noResultsMountEl = document.getElementById('no-results-recommendations-mount');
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
        if (this.searchId) {
          memoryService.saveSearchState(this.searchId, { currentSort: this.currentSort });
          if (this.chatRefinement) this.chatRefinement.update();
        }
        this.applySortAndRender();
      });
    }

    const resetEmptyBtn = document.getElementById('btn-empty-reset');
    if (resetEmptyBtn && this.filterPanel) {
      resetEmptyBtn.addEventListener('click', () => {
        this.resetAllFilters();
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
    if (this.noResultsMountEl) this.noResultsMountEl.style.display = 'none';
    this.productGridEl.innerHTML = renderSkeletonGridHTML(6);

    try {
      this.catalog = await productService.getAllProducts();

      // Retrieve or restore search session
      const targetSearchId = memoryService.getActiveSearchId();
      let searchDoc = targetSearchId ? memoryService.getSearchState(targetSearchId) : null;
      this.activeSearch = Storage.getSession('snapfind_active_search');

      // Initialize Filter Panel
      if (!this.filterPanel) {
        this.filterPanel = new FilterPanel({
          sidebarEl: document.getElementById('filters-sidebar'),
          mobileModalEl: document.getElementById('mobile-filter-modal'),
          categories: productService.getCategories(),
          colors: productService.getColors(),
          materials: productService.getMaterials(),
          onFilterChange: (filters) => this.handleFilterPanelChange(filters)
        });
      }

      const hasActiveSearch = Boolean(this.activeSearch && this.activeSearch.imageUrl);
      const hasSearchDoc = Boolean(searchDoc && searchDoc.imageUrl);

      if (hasActiveSearch || hasSearchDoc) {
        await this.handleVisualSearch(searchDoc);
      } else {
        this.handleExploreMode(this.catalog);
      }
    } catch (err) {
      console.error('[Results] Error during search pipeline:', err);
      this.productGridEl.innerHTML = '';
      this.productGridEl.style.display = 'none';
      if (this.noResultsMountEl) this.noResultsMountEl.style.display = 'none';
      this.emptyStateEl.style.display = 'none';
      this.errorStateEl.style.display = 'flex';
      const desc = document.getElementById('error-desc');
      if (desc) desc.textContent = err.message || 'We encountered an issue analyzing this image. Please retry or pick a different photo.';
    }
  }

  async handleVisualSearch(existingSearchDoc = null) {
    let searchDoc = existingSearchDoc;
    let aiSource = searchDoc?.aiSource || (geminiService.hasApiKey() ? 'gemini' : 'cv');

    // Determine if this search session needs initial AI multimodal analysis
    // A document needs analysis if it has no doc yet OR if detectedAttributes has not been populated
    const needsAnalysis = !searchDoc || !searchDoc.detectedAttributes;

    if (needsAnalysis) {
      const activeData = this.activeSearch || searchDoc || {};
      const searchId = activeData.searchId || searchDoc?.searchId || memoryService.generateSearchId();
      const imageUrl = activeData.imageUrl || searchDoc?.imageUrl;
      const queryName = activeData.queryName || searchDoc?.queryName || '';
      let attributes = activeData.detectedAttributes || searchDoc?.detectedAttributes;

      if (!imageUrl) {
        throw new Error('No product image found. Please upload or select a photo to search.');
      }

      this.searchId = searchId;

      // 1. Multimodal visual embedding
      this.queryEmbedding = await extractClientVisualEmbedding(imageUrl);

      // 2. Multimodal AI Attribute Understanding
      if (!attributes) {
        const aiResult = await geminiService.analyzeImage(imageUrl, queryName);
        attributes = aiResult.attributes;
        aiSource = aiResult.source;
      }

      this.detectedAttributes = attributes || geminiService.getDefaultAttributes();
      this.aiSource = aiSource;

      // 3. Initialize persistent search session in memoryService
      searchDoc = memoryService.initSearchSession({
        searchId: this.searchId,
        imageUrl,
        queryName: queryName || '',
        detectedAttributes: this.detectedAttributes,
        queryEmbedding: this.queryEmbedding,
        initialSort: 'best_match'
      });
      searchDoc.aiSource = aiSource;
      memoryService.saveSearchState(this.searchId, {
        aiSource,
        detectedAttributes: this.detectedAttributes,
        queryEmbedding: this.queryEmbedding
      });
    } else {
      // Restoring from memory
      this.searchId = searchDoc.searchId;
      this.detectedAttributes = searchDoc.detectedAttributes || geminiService.getDefaultAttributes();
      this.queryEmbedding = searchDoc.queryEmbedding || await extractClientVisualEmbedding(searchDoc.imageUrl);
      this.currentFilters = searchDoc.currentFilters || {};
      this.currentSort = searchDoc.currentSort || 'best_match';
      this.aiSource = searchDoc.aiSource || (geminiService.hasApiKey() ? 'gemini' : 'cv');
      aiSource = this.aiSource;
    }

    // Set active ID
    memoryService.setActiveSearchId(this.searchId);

    // Display image thumbnail & headers
    this.thumbnailWrap.style.display = 'block';
    this.thumbnailImg.src = searchDoc.imageUrl;
    this.searchTitle.textContent = searchDoc.queryName
      ? `Matches for "${searchDoc.queryName}"`
      : 'AI Visual Search Results';

    // Render detected attribute tags
    this.renderAITags(this.detectedAttributes, aiSource);

    // 4. Initial Hybrid Ranking with intelligent scoping
    // Strict scoping applies when Gemini vision confirmed product or confidence is high
    const isStrictScope = (aiSource === 'gemini') || (this.detectedAttributes?.confidence === 'high');
    this.allRankedProducts = hybridMatcher.rankProducts({
      queryEmbedding: this.queryEmbedding,
      detectedAttributes: this.detectedAttributes,
      catalog: this.catalog,
      enforceStrictGrouping: isStrictScope
    });

    const detectedGroup = detectProductGroup(
      this.detectedAttributes?.productType,
      this.detectedAttributes?.category,
      this.detectedAttributes?.visualDescription
    );
    const groupName = GROUP_DISPLAY_NAMES[detectedGroup] || this.detectedAttributes?.productType || 'products';

    if (detectedGroup === PRODUCT_GROUPS.SHIRT && !searchDoc.queryName && isStrictScope) {
      this.searchTitle.textContent = 'AI Visual Search — Shirts & Tops';
    }

    this.searchSubtitle.textContent = `Found ${this.allRankedProducts.length} visually matched ${groupName.toLowerCase()} ranked by AI similarity score`;

    // 5. Initialize Inline Conversational AI Refinement Assistant
    if (this.chatMountEl) {
      this.chatRefinement = new ChatRefinement({
        containerEl: this.chatMountEl,
        searchId: this.searchId,
        onRefinementApplied: (result) => this.handleRefinementApplied(result)
      });
    }

    // 6. Sync active filters and sort
    this.currentFilters = searchDoc.currentFilters || {
      category: this.detectedAttributes?.category || null,
      productTypeGroup: detectedGroup !== PRODUCT_GROUPS.OTHER ? detectedGroup : null,
      colors: [],
      materials: [],
      styles: [],
      minScore: 0,
      maxPrice: null
    };

    this.currentSort = searchDoc.currentSort || 'best_match';
    if (this.sortSelect) this.sortSelect.value = this.currentSort;

    // Sync FilterPanel UI controls to reflect state
    this.filterPanel.setFilters(this.currentFilters, false);

    // 7. Apply active filters & render products
    this.applySortAndRender();
  }

  handleExploreMode(catalog) {
    this.thumbnailWrap.style.display = 'none';
    this.aiPanel.style.display = 'none';
    if (this.chatMountEl) this.chatMountEl.innerHTML = '';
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

    const connectPill = this.aiTagsContainer.querySelector('#ai-connect-pill');
    if (connectPill) {
      connectPill.addEventListener('click', () => {
        initAIKeyModal().open();
      });
    }
  }

  /**
   * Invoked when conversational refinement assistant updates filters/sort
   */
  handleRefinementApplied(result) {
    this.currentFilters = result.updatedFilters;
    this.currentSort = result.updatedSort;

    // Sync FilterPanel UI controls to reflect new constraints
    this.filterPanel.setFilters(this.currentFilters, false);

    // Sync sort select
    if (this.sortSelect) this.sortSelect.value = this.currentSort;

    // Rerank and filter products
    this.applySortAndRender();
  }

  /**
   * Invoked when user modifies filters through sidebar or mobile drawer
   */
  handleFilterPanelChange(panelFilters) {
    this.currentFilters = {
      ...this.currentFilters,
      categories: panelFilters.categories,
      minScore: panelFilters.minScore,
      maxPrice: panelFilters.maxPrice,
      colors: panelFilters.colors,
      materials: panelFilters.materials
    };

    if (this.searchId) {
      memoryService.saveSearchState(this.searchId, { currentFilters: this.currentFilters });
      if (this.chatRefinement) this.chatRefinement.update();
    }

    this.applySortAndRender();
  }

  /**
   * Applies active filters, sorts items, and handles empty result relaxation
   */
  applySortAndRender() {
    const filters = this.currentFilters || {};

    this.filteredProducts = this.allRankedProducts.filter(product => {
      // 1. Category
      if (filters.categories && filters.categories.length > 0) {
        if (!filters.categories.includes(product.category)) return false;
      } else if (filters.category) {
        if (product.category.toLowerCase() !== filters.category.toLowerCase()) return false;
      }

      // 2. Strict Price Ceiling (Hard constraint: products above budget are never exact matches)
      if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
        if (product.price > Number(filters.maxPrice)) {
          return false;
        }
      }

      // 3. Min Match Score
      if (filters.minScore > 0 && product.matchScore !== null) {
        if (product.matchScore < Number(filters.minScore)) return false;
      }

      // 4. Colors
      if (filters.colors && filters.colors.length > 0) {
        const pColors = (product.colors || []).map(c => c.toLowerCase());
        const hasColor = filters.colors.some(fc => pColors.some(pc => pc.includes(fc.toLowerCase()) || fc.toLowerCase().includes(pc)));
        if (!hasColor) return false;
      }

      // 5. Materials
      if (filters.materials && filters.materials.length > 0) {
        const pMat = (product.material || '').toLowerCase();
        const hasMat = filters.materials.some(fm => pMat.includes(fm.toLowerCase()));
        if (!hasMat) return false;
      }

      return true;
    });

    // Apply Sorting
    if (this.currentSort === 'price_asc') {
      this.filteredProducts.sort((a, b) => a.price - b.price);
    } else if (this.currentSort === 'price_desc') {
      this.filteredProducts.sort((a, b) => b.price - a.price);
    } else {
      // Best Match
      this.filteredProducts.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }

    // Render results or intelligent no-results alternatives
    if (this.filteredProducts.length === 0) {
      this.renderNoResultsState();
    } else {
      this.renderMatchedResultsState();
    }
  }

  renderMatchedResultsState() {
    this.errorStateEl.style.display = 'none';
    if (this.noResultsMountEl) this.noResultsMountEl.style.display = 'none';
    this.emptyStateEl.style.display = 'none';
    this.productGridEl.style.display = 'grid';
    this.productGrid.render(this.filteredProducts);
    this.visibleCountText.textContent = `Showing ${this.filteredProducts.length} of ${this.allRankedProducts.length} items`;
  }

  /**
   * Renders intelligent no-results diagnostic, relaxed alternatives, and actionable adjustments
   */
  renderNoResultsState() {
    this.errorStateEl.style.display = 'none';
    this.productGridEl.innerHTML = '';
    this.productGridEl.style.display = 'none';
    this.visibleCountText.textContent = '0 exact matches';

    if (this.noResultsMountEl) {
      this.emptyStateEl.style.display = 'none';
      this.noResultsMountEl.style.display = 'block';

      const recommendationData = recommendationService.generateAlternatives({
        catalog: this.allRankedProducts.length ? this.allRankedProducts : this.catalog,
        filters: this.currentFilters,
        detectedAttributes: this.detectedAttributes,
        queryEmbedding: this.queryEmbedding
      });

      new NoResultsPanel({
        containerEl: this.noResultsMountEl,
        recommendationData,
        onAdjustmentClick: (adj) => this.handleActionableAdjustment(adj)
      });
    } else {
      this.emptyStateEl.style.display = 'flex';
    }
  }

  /**
   * Applies an actionable adjustment button from the NoResultsPanel
   */
  async handleActionableAdjustment(adjustment) {
    if (adjustment.type === 'reset') {
      this.resetAllFilters();
      return;
    }

    if (adjustment.type === 'remove') {
      if (adjustment.filterKey === 'colors') this.currentFilters.colors = [];
      if (adjustment.filterKey === 'materials') this.currentFilters.materials = [];
      if (adjustment.filterKey === 'maxPrice') this.currentFilters.maxPrice = null;
    } else if (adjustment.type === 'modify') {
      if (adjustment.filterKey === 'maxPrice') this.currentFilters.maxPrice = adjustment.newValue;
      if (adjustment.filterKey === 'minScore') this.currentFilters.minScore = adjustment.newValue;
    }

    // Persist to memory
    if (this.searchId) {
      memoryService.saveSearchState(this.searchId, { currentFilters: this.currentFilters });
      memoryService.addMessage(this.searchId, {
        role: 'assistant',
        content: `Adjusted search: ${adjustment.label}.`
      });
      if (this.chatRefinement) this.chatRefinement.update();
    }

    // Sync FilterPanel and re-render
    this.filterPanel.setFilters(this.currentFilters, false);
    this.applySortAndRender();
  }

  resetAllFilters() {
    this.currentFilters = {
      category: this.detectedAttributes?.category || null,
      productTypeGroup: detectProductGroup(this.detectedAttributes?.productType, this.detectedAttributes?.category),
      colors: [],
      materials: [],
      styles: [],
      minScore: 0,
      maxPrice: null
    };

    this.currentSort = 'best_match';
    if (this.sortSelect) this.sortSelect.value = 'best_match';

    if (this.searchId) {
      memoryService.saveSearchState(this.searchId, {
        currentFilters: this.currentFilters,
        currentSort: this.currentSort
      });
      memoryService.addMessage(this.searchId, {
        role: 'assistant',
        content: 'Reset all filters back to initial visual search results.'
      });
      if (this.chatRefinement) this.chatRefinement.update();
    }

    this.filterPanel.resetFilters();
    this.applySortAndRender();
  }
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ResultsPageController());
} else {
  new ResultsPageController();
}
