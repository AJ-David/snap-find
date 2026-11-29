/**
 * SnapFind — Conversational Refinement Component
 * Inline conversational AI assistant mounted directly above product results.
 * Manages message thread, suggestion chips, input states, and search updates.
 */
import { refinementService } from '../services/refinement-service.js';
import { memoryService } from '../services/memory-service.js';
import { formatNaira } from '../utils/formatters.js';

export class ChatRefinement {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.containerEl
   * @param {string} options.searchId
   * @param {Function} options.onRefinementApplied
   */
  constructor({ containerEl, searchId, onRefinementApplied }) {
    this.containerEl = containerEl;
    this.searchId = searchId;
    this.onRefinementApplied = onRefinementApplied;

    this.isProcessing = false;
    this.activeRequestId = 0;

    this.init();
  }

  init() {
    if (!this.containerEl) return;
    this.render();
    this.bindEvents();
    this.scrollToBottom();
  }

  setSearchId(newSearchId) {
    this.searchId = newSearchId;
    this.update();
  }

  update() {
    this.renderMessages();
    this.renderActiveBadges();
    this.renderChips();
    this.scrollToBottom();
  }

  render() {
    this.containerEl.innerHTML = `
      <section class="chat-refinement-card" id="chat-refinement-component" aria-label="AI Search Assistant">
        <header class="chat-refinement-header">
          <div class="chat-refinement-title-wrap">
            <div class="chat-refinement-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
              </svg>
            </div>
            <div>
              <h2 class="chat-refinement-title">AI Search Assistant</h2>
              <p class="chat-refinement-subtitle">Looking for something different? Refine your search naturally.</p>
            </div>
          </div>
          <div class="chat-active-badges" id="chat-active-badges">
            <!-- Rendered dynamically -->
          </div>
        </header>

        <div class="chat-messages-container" id="chat-messages-thread" role="log" aria-live="polite">
          <!-- Messages rendered dynamically -->
        </div>

        <div class="chat-chips-wrap" id="chat-chips-container" role="group" aria-label="Suggested refinement prompts">
          <!-- Suggestion chips rendered dynamically -->
        </div>

        <form class="chat-input-bar" id="chat-refinement-form">
          <input
            type="text"
            id="chat-input-text"
            class="chat-input-field"
            placeholder="Tell SnapFind what you'd like to change (e.g. 'Same but black', 'Under NGN 20k')..."
            autocomplete="off"
            aria-label="Natural language search instruction"
          />
          <button type="submit" class="chat-send-btn" id="chat-send-btn" aria-label="Send refinement">
            <span>Refine</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </form>
      </section>
    `;

    this.messagesThreadEl = this.containerEl.querySelector('#chat-messages-thread');
    this.chipsContainerEl = this.containerEl.querySelector('#chat-chips-container');
    this.badgesContainerEl = this.containerEl.querySelector('#chat-active-badges');
    this.formEl = this.containerEl.querySelector('#chat-refinement-form');
    this.inputEl = this.containerEl.querySelector('#chat-input-text');
    this.submitBtnEl = this.containerEl.querySelector('#chat-send-btn');

    this.update();
  }

  bindEvents() {
    if (this.formEl) {
      this.formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.inputEl.value.trim();
        if (text && !this.isProcessing) {
          this.submitInstruction(text);
        }
      });
    }

    if (this.chipsContainerEl) {
      this.chipsContainerEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chat-chip-btn');
        if (btn && !this.isProcessing) {
          const prompt = btn.dataset.prompt;
          if (prompt) {
            this.inputEl.value = prompt;
            this.submitInstruction(prompt);
          }
        }
      });
    }
  }

  renderMessages() {
    if (!this.messagesThreadEl) return;
    const messages = memoryService.getMessages(this.searchId);

    this.messagesThreadEl.innerHTML = messages.map(msg => {
      const isUser = msg.role === 'user';
      return `
        <div class="chat-message ${isUser ? 'chat-message-user' : 'chat-message-assistant'}">
          <div class="chat-avatar ${isUser ? '' : 'chat-avatar-ai'}" aria-hidden="true">
            ${isUser ? 'You' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>'}
          </div>
          <div class="chat-bubble">
            ${this.escapeHTML(msg.content)}
          </div>
        </div>
      `;
    }).join('');
  }

  renderActiveBadges() {
    if (!this.badgesContainerEl) return;
    const doc = memoryService.getSearchState(this.searchId);
    const filters = doc?.currentFilters || {};
    const sort = doc?.currentSort || 'best_match';

    const badges = [];

    if (filters.colors && filters.colors.length) {
      badges.push(`<span class="chat-active-badge">Color: ${filters.colors.join(', ')}</span>`);
    }

    if (filters.materials && filters.materials.length) {
      badges.push(`<span class="chat-active-badge">Material: ${filters.materials.join(', ')}</span>`);
    }

    if (filters.maxPrice) {
      badges.push(`<span class="chat-active-badge">Max: ${formatNaira(filters.maxPrice)}</span>`);
    }

    if (sort === 'price_asc') {
      badges.push(`<span class="chat-active-badge">Sort: Lowest Price</span>`);
    } else if (sort === 'price_desc') {
      badges.push(`<span class="chat-active-badge">Sort: Highest Price</span>`);
    }

    this.badgesContainerEl.innerHTML = badges.join('');
  }

  renderChips() {
    if (!this.chipsContainerEl) return;
    const doc = memoryService.getSearchState(this.searchId);
    const filters = doc?.currentFilters || {};
    const category = (doc?.detectedAttributes?.category || '').toLowerCase();

    const chips = [];

    // Contextual suggestion chips based on active filters
    if (!filters.colors || !filters.colors.includes('Black')) {
      chips.push({ label: 'Same but black', prompt: 'Same but black' });
    } else {
      chips.push({ label: 'Any colour is fine', prompt: 'Any colour is fine' });
    }

    if (!filters.maxPrice) {
      chips.push({ label: 'Under NGN 20k', prompt: 'Under NGN 20k' });
    } else {
      chips.push({ label: 'Remove budget limit', prompt: 'No price limit' });
    }

    if (doc?.currentSort !== 'price_asc') {
      chips.push({ label: 'Show cheaper options', prompt: 'Show cheaper ones' });
    }

    if (category.includes('fashion') || category.includes('footwear')) {
      chips.push({ label: 'Only leather', prompt: 'Only leather' });
    } else if (category.includes('electronics')) {
      chips.push({ label: 'Under NGN 40k', prompt: 'Under NGN 40k' });
    }

    chips.push({ label: 'Reset all filters', prompt: 'Reset all filters' });

    this.chipsContainerEl.innerHTML = chips.map(c => `
      <button type="button" class="chat-chip-btn" data-prompt="${this.escapeHTML(c.prompt)}" ${this.isProcessing ? 'disabled' : ''}>
        <span>${this.escapeHTML(c.label)}</span>
      </button>
    `).join('');
  }

  async submitInstruction(text) {
    if (!text || this.isProcessing) return;

    this.isProcessing = true;
    const requestId = ++this.activeRequestId;

    // Clear input
    this.inputEl.value = '';
    this.inputEl.disabled = true;
    this.submitBtnEl.disabled = true;

    // Render user bubble immediately
    this.renderMessages();
    this.renderChips();
    this.showTypingIndicator();
    this.scrollToBottom();

    try {
      const result = await refinementService.processRefinement({
        searchId: this.searchId,
        userInstruction: text
      });

      // Ignore outdated responses from race conditions
      if (requestId !== this.activeRequestId) return;

      this.removeTypingIndicator();
      this.update();

      if (this.onRefinementApplied) {
        this.onRefinementApplied(result);
      }
    } catch (err) {
      console.error('[ChatRefinement] Error processing refinement:', err);
      this.removeTypingIndicator();

      // Show error assistant bubble with retry action
      memoryService.addMessage(this.searchId, {
        role: 'assistant',
        content: `I couldn't process that update: ${err.message || 'Please check your connection and try again.'}`
      });
      this.update();
    } finally {
      this.isProcessing = false;
      this.inputEl.disabled = false;
      this.submitBtnEl.disabled = false;
      this.inputEl.focus();
      this.scrollToBottom();
    }
  }

  showTypingIndicator() {
    this.removeTypingIndicator();
    const typingEl = document.createElement('div');
    typingEl.id = 'chat-typing-indicator';
    typingEl.className = 'chat-message chat-message-assistant';
    typingEl.innerHTML = `
      <div class="chat-avatar chat-avatar-ai">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      </div>
      <div class="chat-bubble">
        <div class="chat-typing-dots">
          <span class="chat-dot"></span>
          <span class="chat-dot"></span>
          <span class="chat-dot"></span>
        </div>
      </div>
    `;
    this.messagesThreadEl.appendChild(typingEl);
  }

  removeTypingIndicator() {
    const existing = this.messagesThreadEl?.querySelector('#chat-typing-indicator');
    if (existing) existing.remove();
  }

  scrollToBottom() {
    if (this.messagesThreadEl) {
      this.messagesThreadEl.scrollTop = this.messagesThreadEl.scrollHeight;
    }
  }

  escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
