/**
 * SnapFind — Navbar Component
 * Renders consistent header navigation, responsive mobile menu, AI settings trigger, and live cart badge.
 */
import { cartService } from '../services/cart-service.js';
import { initCartDrawer } from './cart-drawer.js';

export function renderNavbar(activePage = 'home') {
  const mount = document.getElementById('navbar-mount');
  if (!mount) return;

  const cartDrawer = initCartDrawer();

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

        <!-- Nav Actions (Cart, Mobile Toggle) -->
        <div class="nav-actions">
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
        </ul>
      </nav>
    </header>
  `;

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
