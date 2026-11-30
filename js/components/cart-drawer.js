/**
 * SnapFind — Cart Drawer Component
 * Interactive slide-out cart with quantity controls, subtotal, and mock checkout.
 */
import { cartService } from '../services/cart-service.js';
import { formatNaira } from '../utils/formatters.js';
import { showToast } from './toast.js';
import { initCheckoutModal } from './checkout-modal.js';

class CartDrawer {
  constructor() {
    this.isOpen = false;
    this.initDOM();
    this.bindEvents();
    cartService.subscribe((items, summary) => this.render(items, summary));
  }

  initDOM() {
    // Overlay
    this.overlay = document.createElement('div');
    this.overlay.className = 'cart-overlay';
    this.overlay.setAttribute('aria-hidden', 'true');

    // Drawer container
    this.drawer = document.createElement('aside');
    this.drawer.className = 'cart-drawer';
    this.drawer.setAttribute('aria-label', 'Shopping Cart');
    this.drawer.setAttribute('role', 'dialog');

    this.drawer.innerHTML = `
      <div class="cart-header">
        <div class="cart-header-title">
          <span>Your Bag</span>
          <span class="cart-count-badge" id="cart-header-count">0</span>
        </div>
        <button type="button" class="cart-close-btn" id="cart-close-btn" aria-label="Close Bag">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div class="cart-body" id="cart-items-container">
        <!-- Dynamic items or empty state -->
      </div>

      <div class="cart-footer" id="cart-footer">
        <div class="cart-summary-row">
          <span>Estimated Subtotal</span>
          <span id="cart-subtotal-val">₦0</span>
        </div>
        <div class="cart-summary-row">
          <span>Shipping & Taxes</span>
          <span>Calculated at checkout</span>
        </div>
        <div class="cart-summary-row total">
          <span>Total</span>
          <span id="cart-total-val">₦0</span>
        </div>
        <button type="button" class="btn btn-primary btn-lg cart-checkout-btn" id="cart-checkout-btn">
          Proceed to Checkout
        </button>
      </div>
    `;

    document.body.appendChild(this.overlay);
    document.body.appendChild(this.drawer);

    this.itemsContainer = this.drawer.querySelector('#cart-items-container');
    this.footer = this.drawer.querySelector('#cart-footer');
    this.headerCount = this.drawer.querySelector('#cart-header-count');
    this.subtotalVal = this.drawer.querySelector('#cart-subtotal-val');
    this.totalVal = this.drawer.querySelector('#cart-total-val');
    this.checkoutBtn = this.drawer.querySelector('#cart-checkout-btn');
  }

  openCheckoutModal(customItems = null, isDirectBuyNow = false) {
    const items = customItems || cartService.getItems();
    if (!items || items.length === 0) {
      showToast('Your bag is empty.', 'info');
      return;
    }

    this.close();
    initCheckoutModal().open(items, isDirectBuyNow);
  }

  bindEvents() {
    this.overlay.addEventListener('click', () => this.close());
    this.drawer.querySelector('#cart-close-btn').addEventListener('click', () => this.close());
    this.checkoutBtn.addEventListener('click', () => this.openCheckoutModal());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });

    // Delegate item clicks (qty increment, decrement, delete)
    this.itemsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (!action || !id) return;

      if (action === 'remove') {
        cartService.removeItem(id);
        showToast('Item removed from bag', 'info');
      } else if (action === 'increase') {
        const item = cartService.getItems().find(i => i.id === id);
        if (item) cartService.updateQuantity(id, (item.quantity || 1) + 1);
      } else if (action === 'decrease') {
        const item = cartService.getItems().find(i => i.id === id);
        if (item) cartService.updateQuantity(id, (item.quantity || 1) - 1);
      }
    });
  }

  open() {
    this.isOpen = true;
    this.overlay.classList.add('is-open');
    this.drawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.isOpen = false;
    this.overlay.classList.remove('is-open');
    this.drawer.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  render(items, summary) {
    this.headerCount.textContent = summary.totalCount;
    this.subtotalVal.textContent = formatNaira(summary.subtotal);
    this.totalVal.textContent = formatNaira(summary.subtotal);

    if (summary.isEmpty) {
      this.footer.style.display = 'none';
      this.itemsContainer.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          </div>
          <h3 class="cart-empty-title">Your bag is empty</h3>
          <p class="cart-empty-desc">Snap or upload a photo to discover and add matching products.</p>
          <a href="index.html" class="btn btn-secondary btn-sm" style="margin-top: var(--space-2);">Start Visual Search</a>
        </div>
      `;
      return;
    }

    this.footer.style.display = 'flex';
    this.itemsContainer.innerHTML = items.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <img src="${item.imageUrl}" alt="${item.name}" class="cart-item-img" loading="lazy" />
        <div class="cart-item-info">
          <div>
            <div class="cart-item-top">
              <a href="product.html?id=${item.id}" class="cart-item-title">${item.name}</a>
              <button type="button" class="cart-item-remove" data-action="remove" data-id="${item.id}" aria-label="Remove ${item.name}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </div>
            <div class="cart-item-category">${item.category || 'Product'}</div>
          </div>
          <div class="cart-item-bottom">
            <span class="cart-item-price">${formatNaira(item.price)}</span>
            <div class="cart-qty-controls">
              <button type="button" class="cart-qty-btn" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">−</button>
              <span class="cart-qty-value">${item.quantity || 1}</span>
              <button type="button" class="cart-qty-btn" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }
}

export let cartDrawerInstance = null;

export function initCartDrawer() {
  if (!cartDrawerInstance) {
    cartDrawerInstance = new CartDrawer();
  }
  return cartDrawerInstance;
}
