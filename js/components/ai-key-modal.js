/**
 * SnapFind — AI Configuration & Gemini API Key Modal
 * Allows users to inspect AI model status and input their Gemini API Key directly in the UI.
 */
import { geminiService } from '../services/gemini-service.js';
import { showToast } from './toast.js';

class AIKeyModal {
  constructor() {
    this.initDOM();
    this.bindEvents();
  }

  initDOM() {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.id = 'ai-config-modal';

    const isConnected = geminiService.hasApiKey();

    this.backdrop.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 8px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color: var(--accent-primary);"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <h2 class="modal-title">AI Engine Settings</h2>
          </div>
          <button type="button" class="modal-close-btn" id="ai-modal-close" aria-label="Close modal">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p style="font-size: var(--font-size-sm); color: var(--text-secondary); line-height: 1.5; margin-bottom: var(--space-4);">
            SnapFind uses <strong>Google Gemini 1.5 Flash</strong> multimodal vision to extract product categories, textures, materials, and silhouettes with high precision.
          </p>

          <div style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-4);">
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: var(--font-size-sm);">
              <span style="font-weight: 600;">Current AI Status:</span>
              <span id="ai-status-indicator" style="font-weight: 700; color: ${isConnected ? 'var(--success)' : 'var(--text-secondary)'};">
                ${isConnected ? '● Connected to Gemini 1.5 Flash' : '⚡ Smart Computer Vision Engine'}
              </span>
            </div>
          </div>

          <label style="display: block; font-size: var(--font-size-xs); font-weight: 700; color: var(--text-primary); margin-bottom: 6px;">
            Google Gemini API Key
          </label>
          <div style="display: flex; gap: var(--space-2); margin-bottom: var(--space-2);">
            <input
              type="password"
              id="gemini-key-input"
              value="${geminiService.apiKey || ''}"
              placeholder="Paste AI Studio API key (AIzaSy...)"
              style="flex-grow: 1; padding: 10px 12px; font-size: var(--font-size-sm); border: 1px solid var(--border-color); border-radius: var(--radius-sm); font-family: monospace;"
            />
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-key-visibility">Show</button>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: var(--space-2);">
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style="font-size: var(--font-size-xs); color: var(--accent-primary); text-decoration: underline;">
              Get a free API key at Google AI Studio ↗
            </a>
            <button type="button" class="btn btn-outline btn-sm" id="btn-test-gemini-key">
              Test Connection
            </button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="ai-modal-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="btn-save-gemini-key">Save & Apply</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.backdrop);
  }

  bindEvents() {
    this.backdrop.querySelector('#ai-modal-close').addEventListener('click', () => this.close());
    this.backdrop.querySelector('#ai-modal-cancel').addEventListener('click', () => this.close());

    // Toggle visibility
    const input = this.backdrop.querySelector('#gemini-key-input');
    const toggleBtn = this.backdrop.querySelector('#btn-toggle-key-visibility');
    toggleBtn.addEventListener('click', () => {
      if (input.type === 'password') {
        input.type = 'text';
        toggleBtn.textContent = 'Hide';
      } else {
        input.type = 'password';
        toggleBtn.textContent = 'Show';
      }
    });

    // Test connection
    const testBtn = this.backdrop.querySelector('#btn-test-gemini-key');
    testBtn.addEventListener('click', async () => {
      const val = input.value.trim();
      if (!val) {
        showToast('Please enter an API key to test.', 'error');
        return;
      }
      testBtn.disabled = true;
      testBtn.textContent = 'Testing...';
      try {
        await geminiService.testApiKey(val);
        showToast('✓ Gemini API connected successfully!', 'success');
      } catch (err) {
        showToast(`Connection failed: ${err.message}`, 'error');
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = 'Test Connection';
      }
    });

    // Save key
    const saveBtn = this.backdrop.querySelector('#btn-save-gemini-key');
    saveBtn.addEventListener('click', () => {
      const val = input.value.trim();
      geminiService.setApiKey(val);
      showToast(val ? 'Gemini API Key saved and activated!' : 'Gemini Key cleared.', 'success');
      this.close();
      // Reload current search if on results page
      if (window.location.pathname.includes('results')) {
        window.location.reload();
      }
    });
  }

  open() {
    this.backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }
}

let aiKeyModalInstance = null;

export function initAIKeyModal() {
  if (!aiKeyModalInstance) {
    aiKeyModalInstance = new AIKeyModal();
  }
  return aiKeyModalInstance;
}
