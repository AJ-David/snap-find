/**
 * SnapFind — Navbar Component
 * Renders consistent header navigation, responsive mobile menu, AI settings trigger, and live cart badge.
 */
import { cartService } from '../services/cart-service.js';
import { initCartDrawer } from './cart-drawer.js';
import { initAIKeyModal } from './ai-key-modal.js';
import { geminiService } from '../services/gemini-service.js';

export function renderNavbar(activePage = 'home') {
  const mount = document.getElementById('navbar-mount');
  if (!mount) return;

  const cartDrawer = initCartDrawer();
  const aiModal = initAIKeyModal();

  const isGeminiConnected = geminiService.hasApiKey();

  mount.innerHTML = `
    <header class="site-header">
      <div class="container">
        <!-- Brand Logo -->
        <a href="index.html" class="brand-logo" aria-label="SnapFind Home">
          <div class="brand-icon-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          </div>
          <span>SnapFind<span class="accent-dot">.</span></span>
        </a>

        <!-- Desktop Navigation Links -->
        <ul class="nav-links">
          <li><a href="index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Visual Search</a></li>
          <li><a href="results.html" class="nav-link ${activePage === 'explore' ? 'active' : ''}">Explore Catalog</a></li>
          <li><a href="index.html#how-it-works" class="nav-link">How It Works</a></li>
        </ul>

        <!-- Nav Actions (AI Settings, Cart, Mobile Toggle) -->
        <div class="nav-actions">
          <button type="button" class="btn btn-outline btn-sm ai-settings-btn" id="nav-ai-btn" aria-label="AI Engine Settings" title="Configure Gemini AI">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color: ${isGeminiConnected ? 'var(--success)' : 'var(--accent-primary)'};"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <span style="font-size: 11px;">${isGeminiConnected ? 'Gemini 1.5 Active' : 'AI Settings'}</span>
          </button>

          <button type="button" class="cart-toggle-btn" id="nav-cart-btn" aria-label="Open Cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            <span class="cart-badge" id="nav-cart-badge">0</span>
          </button>

          <button type="button" class="mobile-nav-toggle" id="mobile-menu-toggle" aria-label="Toggle menu" aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Navigation -->
      <nav class="mobile-nav-menu" id="mobile-nav-menu" aria-label="Mobile Navigation">
        <ul class="mobile-nav-links">
          <li><a href="index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Visual Search</a></li>
          <li><a href="results.html" class="nav-link ${activePage === 'explore' ? 'active' : ''}">Explore Catalog</a></li>
          <li><a href="index.html#how-it-works" class="nav-link" id="mobile-link-how">How It Works</a></li>
          <li>
            <button type="button" class="btn btn-outline btn-sm" id="mobile-ai-btn" style="width: 100%; justify-content: flex-start; gap: 8px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
              <span>${isGeminiConnected ? 'Gemini 1.5 Connected' : 'Configure Gemini AI Key'}</span>
            </button>
          </li>
        </ul>
      </nav>
    </header>
  `;

  // Bind AI Modal
  const aiBtn = mount.querySelector('#nav-ai-btn');
  if (aiBtn) aiBtn.addEventListener('click', () => aiModal.open());

  const mobileAiBtn = mount.querySelector('#mobile-ai-btn');
  if (mobileAiBtn) mobileAiBtn.addEventListener('click', () => {
    mount.querySelector('#mobile-nav-menu').classList.remove('is-open');
    aiModal.open();
  });

  // Bind cart toggle
  const cartBtn = mount.querySelector('#nav-cart-btn');
  const cartBadge = mount.querySelector('#nav-cart-badge');
  cartBtn.addEventListener('click', () => cartDrawer.open());

  // Subscribe cart badge
  cartService.subscribe((_, summary) => {
    cartBadge.textContent = summary.totalCount;
    if (summary.totalCount > 0) {
      cartBadge.classList.add('has-items');
    } else {
      cartBadge.classList.remove('has-items');
    }
  });

  // Mobile menu toggle
  const menuToggle = mount.querySelector('#mobile-menu-toggle');
  const mobileMenu = mount.querySelector('#mobile-nav-menu');

  menuToggle.addEventListener('click', () => {
    const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isExpanded));
    mobileMenu.classList.toggle('is-open');
  });

  const mobileHowLink = mount.querySelector('#mobile-link-how');
  if (mobileHowLink) {
    mobileHowLink.addEventListener('click', () => {
      mobileMenu.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  }
}
