/**
 * SnapFind — Order Confirmation & Live Tracking Page Controller
 * Verifies Paystack payments with the backend, updates local stock,
 * and displays full order status, delivery details, and item receipts.
 */
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initCartDrawer } from '../components/cart-drawer.js';
import { orderService } from '../services/order-service.js';
import { formatNaira } from '../utils/formatters.js';
import { showToast } from '../components/toast.js';

class OrderPageController {
  constructor() {
    this.mount = document.getElementById('order-content-mount');
    this.initChrome();
    this.handleRoute();
  }

  initChrome() {
    renderNavbar();
    renderFooter();
    initCartDrawer();
  }

  async handleRoute() {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('orderId');
    const reference = params.get('reference');
    const isSandbox = params.get('sandbox') === 'true' || params.get('mock') === 'true';

    if (orderId) {
      if (reference || isSandbox) {
        await this.verifyAndRenderOrder(orderId, reference || `sandbox_${Date.now()}`);
      } else {
        await this.fetchAndRenderOrder(orderId);
      }
    } else {
      this.renderOrderLookupForm();
    }
  }

  renderLoading(title = 'Verifying Payment...', subtitle = 'Contacting payment gateway to confirm your transaction.') {
    this.mount.innerHTML = `
      <div class="order-status-card" style="text-align: center; padding: 60px 24px;">
        <div class="btn-spinner" style="width: 44px; height: 44px; border-width: 3px; border-color: rgba(37, 99, 235, 0.2); border-top-color: var(--accent-primary, #2563EB); margin: 0 auto 20px auto;"></div>
        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--text-primary, #111827); margin-bottom: 8px;">${title}</h2>
        <p style="font-size: var(--font-size-sm, 0.875rem); color: var(--text-secondary, #6B7280); max-width: 440px; margin: 0 auto;">${subtitle}</p>
      </div>
    `;
  }

  async verifyAndRenderOrder(orderId, reference) {
    this.renderLoading('Verifying Payment with Paystack...', 'Please hold on while we independently verify your transaction and prepare your order.');

    try {
      const result = await orderService.verifyPayment({ orderId, reference });
      if (result.success && result.order) {
        showToast('Payment verified successfully!', 'success');
        this.renderConfirmedOrder(result.order);
      } else {
        throw new Error('Verification returned incomplete order data.');
      }
    } catch (err) {
      console.error('Payment verification failed:', err);
      this.renderVerificationError(orderId, reference, err.message);
    }
  }

  async fetchAndRenderOrder(orderId, email = null) {
    this.renderLoading('Fetching Order Details...', `Retrieving status for ${orderId}`);

    try {
      const order = await orderService.getOrder(orderId, email);
      this.renderConfirmedOrder(order);
    } catch (err) {
      console.error('Failed to get order:', err);
      this.renderOrderNotFound(orderId, err.message);
    }
  }

  renderConfirmedOrder(order) {
    const isPaid = order.status === 'paid' || order.status === 'processing' || order.status === 'delivered';
    const customer = order.customer || {};
    const items = order.items || [];
    const dateFormatted = order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-NG', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    }) : new Date().toLocaleDateString();

    this.mount.innerHTML = `
      <div class="order-status-card">
        <div class="order-header-main">
          <div class="order-success-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h1 class="order-title">${isPaid ? 'Payment Confirmed & Order Placed!' : 'Order Placed (Payment Pending)'}</h1>
          <p class="order-subtitle">We have confirmed your transaction and started processing your discovery.</p>
          
          <div class="order-id-badge">
            <span>Order ID: <strong>${order.orderId}</strong></span>
            <button type="button" id="btn-copy-id" style="background: none; border: none; cursor: pointer; color: var(--accent-primary, #2563EB); font-size: 0.75rem; text-decoration: underline; margin-left: 4px;" title="Copy Order ID">Copy</button>
          </div>
        </div>

        <!-- 5-Step Order Progression Timeline -->
        <div class="order-timeline">
          <div class="timeline-step completed">
            <div class="timeline-dot">✓</div>
            <span class="timeline-label">Order Placed</span>
          </div>
          <div class="timeline-step ${isPaid ? 'completed' : 'active'}">
            <div class="timeline-dot">${isPaid ? '✓' : '2'}</div>
            <span class="timeline-label">Payment Verified</span>
          </div>
          <div class="timeline-step ${isPaid ? 'active' : ''}">
            <div class="timeline-dot">3</div>
            <span class="timeline-label">Processing</span>
          </div>
          <div class="timeline-step">
            <div class="timeline-dot">4</div>
            <span class="timeline-label">Shipped</span>
          </div>
          <div class="timeline-step">
            <div class="timeline-dot">5</div>
            <span class="timeline-label">Delivered</span>
          </div>
        </div>

        <!-- Details Grid -->
        <div class="order-details-grid">
          <div class="order-info-block">
            <h3 class="order-info-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Delivery Destination
            </h3>
            <div class="order-info-content">
              <strong>${customer.fullName || 'Shopper'}</strong><br />
              ${customer.address || ''}<br />
              ${customer.city || ''}, ${customer.state || 'Nigeria'}<br />
              <span style="color: var(--text-muted); font-size: 0.75rem;">Phone:</span> ${customer.phone || 'N/A'}<br />
              <span style="color: var(--text-muted); font-size: 0.75rem;">Email:</span> ${customer.email || 'N/A'}
            </div>
          </div>

          <div class="order-info-block">
            <h3 class="order-info-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
              Payment Details
            </h3>
            <div class="order-info-content">
              <strong>Provider:</strong> Paystack (Nigeria NGN)<br />
              <strong>Reference:</strong> ${order.paymentReference || 'N/A'}<br />
              <strong>Status:</strong> <span style="color: #10B981; font-weight: 700;">Verified (Paid)</span><br />
              <strong>Date:</strong> ${dateFormatted}
            </div>
          </div>
        </div>
      </div>

      <!-- Order Items Summary -->
      <div class="order-items-card">
        <h3 class="checkout-section-title" style="margin-bottom: var(--space-4);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          Purchased Items (${items.reduce((acc, i) => acc + (i.quantity || 1), 0)})
        </h3>

        <div style="display: flex; flex-direction: column;">
          ${items.map(item => `
            <div class="order-item-row">
              <img src="${item.imageUrl}" alt="${item.name}" class="order-item-img" />
              <div>
                <h4 class="order-item-title">${item.name}</h4>
                <div class="order-item-subtitle">${item.category || 'Product'} • Qty: <strong>${item.quantity || 1}</strong></div>
              </div>
              <div class="order-item-price-col">
                ${formatNaira((item.price || 0) * (item.quantity || 1))}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="checkout-cost-breakdown" style="margin-top: var(--space-4);">
          <div class="cost-row">
            <span>Subtotal</span>
            <span>${formatNaira(order.subtotal || 0)}</span>
          </div>
          <div class="cost-row">
            <span>Delivery Fee</span>
            <span>${order.shippingFee === 0 ? 'FREE' : formatNaira(order.shippingFee || 2500)}</span>
          </div>
          <div class="cost-row total-row">
            <span>Total Paid</span>
            <span class="chk-total-price">${formatNaira(order.total || 0)}</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="order-actions-bar">
        <a href="results.html" class="btn btn-primary btn-lg">Explore More Visual Matches</a>
        <a href="index.html" class="btn btn-secondary btn-lg">Snap Another Photo</a>
        <button type="button" class="btn btn-outline btn-lg" id="btn-print-receipt">Print Receipt</button>
      </div>
    `;

    // Bind copy and print buttons
    const copyBtn = this.mount.querySelector('#btn-copy-id');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(order.orderId);
        showToast('Order ID copied to clipboard!', 'info');
      });
    }

    const printBtn = this.mount.querySelector('#btn-print-receipt');
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }
  }

  renderVerificationError(orderId, reference, errorMsg) {
    this.mount.innerHTML = `
      <div class="order-status-card" style="text-align: center; padding: 48px 24px;">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #FEF2F2; color: #EF4444; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--text-primary, #111827); margin-bottom: 8px;">Payment Verification Notice</h2>
        <p style="font-size: var(--font-size-sm, 0.875rem); color: var(--text-secondary, #6B7280); max-width: 480px; margin: 0 auto 24px auto;">
          ${errorMsg || 'We were unable to confirm payment from the provider. If your money was deducted, our webhook will auto-reconcile your order shortly.'}
        </p>

        <div style="display: flex; gap: 12px; justify-content: center;">
          <button type="button" class="btn btn-primary" id="btn-retry-verify">Retry Verification</button>
          <a href="index.html" class="btn btn-secondary">Return Home</a>
        </div>
      </div>
    `;

    const retryBtn = this.mount.querySelector('#btn-retry-verify');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => this.verifyAndRenderOrder(orderId, reference));
    }
  }

  renderOrderNotFound(orderId, errorMsg) {
    this.mount.innerHTML = `
      <div class="order-status-card" style="text-align: center; padding: 48px 24px;">
        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--text-primary, #111827); margin-bottom: 8px;">Order Not Found</h2>
        <p style="font-size: var(--font-size-sm, 0.875rem); color: var(--text-secondary, #6B7280); max-width: 480px; margin: 0 auto 24px auto;">
          We could not locate an order matching ID <strong>${orderId}</strong>.
        </p>
        <button type="button" class="btn btn-secondary" id="btn-show-lookup">Search Another Order</button>
      </div>
    `;

    const showLookupBtn = this.mount.querySelector('#btn-show-lookup');
    if (showLookupBtn) {
      showLookupBtn.addEventListener('click', () => this.renderOrderLookupForm());
    }
  }

  renderOrderLookupForm() {
    this.mount.innerHTML = `
      <div class="order-lookup-card">
        <div class="order-lookup-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <h2 style="font-size: 1.5rem; font-weight: 800; color: var(--text-primary, #111827); margin-bottom: 8px;">Track Your Order</h2>
        <p style="font-size: var(--font-size-sm, 0.875rem); color: var(--text-secondary, #6B7280); margin-bottom: 24px;">
          Enter your Order ID and the email address used during checkout to track delivery status.
        </p>

        <form id="order-lookup-form" style="display: flex; flex-direction: column; gap: 16px; text-align: left;">
          <div class="form-group">
            <label for="lookup-order-id" style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">Order ID</label>
            <input type="text" id="lookup-order-id" placeholder="e.g. ORD_20261130_ABC123" required style="width: 100%; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 8px;" />
          </div>

          <div class="form-group">
            <label for="lookup-email" style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">Email Address</label>
            <input type="email" id="lookup-email" placeholder="name@example.com" required style="width: 100%; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 8px;" />
          </div>

          <button type="submit" class="btn btn-primary btn-lg" style="margin-top: 8px;">Track Order</button>
        </form>
      </div>
    `;

    const form = this.mount.querySelector('#order-lookup-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderId = form.querySelector('#lookup-order-id').value.trim();
      const email = form.querySelector('#lookup-email').value.trim();
      if (orderId) {
        this.fetchAndRenderOrder(orderId, email);
      }
    });
  }
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new OrderPageController());
} else {
  new OrderPageController();
}
