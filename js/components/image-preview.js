/**
 * SnapFind — Image Preview Component
 * Displays selected photo, enables replace/remove, and initiates visual discovery.
 */

export class ImagePreview {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.containerEl
   * @param {HTMLImageElement} options.imageEl
   * @param {HTMLButtonElement} options.replaceBtnEl
   * @param {HTMLButtonElement} options.clearBtnEl
   * @param {HTMLButtonElement} options.searchBtnEl
   * @param {Function} options.onReplace
   * @param {Function} options.onClear
   * @param {Function} options.onSearch
   */
  constructor({
    containerEl,
    imageEl,
    replaceBtnEl,
    clearBtnEl,
    searchBtnEl,
    onReplace,
    onClear,
    onSearch
  }) {
    this.containerEl = containerEl;
    this.imageEl = imageEl;
    this.replaceBtnEl = replaceBtnEl;
    this.clearBtnEl = clearBtnEl;
    this.searchBtnEl = searchBtnEl;
    this.onReplace = onReplace;
    this.onClear = onClear;
    this.onSearch = onSearch;

    this.currentDataUrl = null;
    this.bindEvents();
  }

  bindEvents() {
    if (this.replaceBtnEl) {
      this.replaceBtnEl.addEventListener('click', () => {
        if (this.onReplace) this.onReplace();
      });
    }

    if (this.clearBtnEl) {
      this.clearBtnEl.addEventListener('click', () => {
        this.clear();
        if (this.onClear) this.onClear();
      });
    }

    if (this.searchBtnEl) {
      this.searchBtnEl.addEventListener('click', () => {
        if (this.onSearch && this.currentDataUrl) {
          this.onSearch(this.currentDataUrl);
        }
      });
    }
  }

  show(dataUrl) {
    this.currentDataUrl = dataUrl;
    this.imageEl.src = dataUrl;
    this.containerEl.classList.add('is-active');
  }

  clear() {
    this.currentDataUrl = null;
    this.imageEl.src = '';
    this.containerEl.classList.remove('is-active');
    this.resetSearchBtn();
  }

  setSearching(isSearching) {
    if (!this.searchBtnEl) return;
    if (isSearching) {
      this.searchBtnEl.disabled = true;
      this.searchBtnEl.innerHTML = `
        <svg class="spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/></svg>
        <span>Analyzing with Gemini...</span>
      `;
    } else {
      this.resetSearchBtn();
    }
  }

  resetSearchBtn() {
    if (!this.searchBtnEl) return;
    this.searchBtnEl.disabled = false;
    this.searchBtnEl.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <span>Search Visually</span>
    `;
  }
}
