/**
 * SnapFind — Production Checkout & Delivery Modal
 * Handles customer delivery address capture, live inventory validation,
 * transparent Nigerian Naira pricing, and Paystack payment initiation.
 */
import { orderService } from '../services/order-service.js';
import { productService } from '../services/product-service.js';
import { cartService } from '../services/cart-service.js';
import { formatNaira } from '../utils/formatters.js';
import { Storage } from '../utils/storage.js';
import { showToast } from './toast.js';

const NIGERIAN_STATES = [
  'Lagos',
  'Abuja FCT',
  'Rivers',
  'Ogun',
  'Oyo',
  'Kano',
  'Enugu',
  'Edo',
  'Delta',
  'Kaduna',
  'Anambra',
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Ebonyi',
  'Ekiti',
  'Gombe',
  'Imo',
  'Jigawa',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Nasarawa',
  'Niger',
  'Ondo',
  'Osun',
  'Plateau',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara'
];

const SAVED_CUSTOMER_KEY = 'snapfind_customer_details';

export class CheckoutModal {
  constructor() {
    this.items = [];
    this.isDirectBuyNow = false;
    this.isOpen = false;
    this.isLoading = false;

    this.initDOM();
  }

  initDOM() {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop checkout-modal-backdrop';
    this.backdrop.id = 'checkout-modal-backdrop';
    this.backdrop.style.display = 'none';

    this.backdrop.innerHTML = `
      <div class="modal-dialog checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">
        <div class="modal-header checkout-modal-header">
          <div>
            <h2 class="modal-title" id="checkout-modal-title">Secure Checkout</h2>
            <p class="checkout-modal-subtitle">Complete your order with verified Paystack payment (NGN)</p>
          </div>
          <button type="button" class="modal-close-btn" id="checkout-close-btn" aria-label="Close Checkout">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="modal-body checkout-modal-body">
          <div id="checkout-error-banner" class="checkout-error-banner" style="display: none;"></div>

          <div class="checkout-layout-grid">
            <!-- Left: Delivery Information Form -->
            <form id="checkout-delivery-form" class="checkout-form" novalidate>
              <h3 class="checkout-section-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                Customer & Delivery Information
              </h3>

              <div class="form-group">
                <label for="chk-fullname">Full Name <span class="required">*</span></label>
                <input type="text" id="chk-fullname" name="fullName" placeholder="e.g. Oluwaseun Adeleke" required autocomplete="name" />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label for="chk-email">Email Address <span class="required">*</span></label>
                  <input type="email" id="chk-email" name="email" placeholder="name@example.com" required autocomplete="email" />
                  <span class="field-hint">Order confirmation & tracking sent here</span>
                </div>

                <div class="form-group">
                  <label for="chk-phone">Phone Number <span class="required">*</span></label>
                  <input type="tel" id="chk-phone" name="phone" placeholder="0801 234 5678" required autocomplete="tel" />
                </div>
              </div>

              <div class="form-group">
                <label for="chk-address">Street Address <span class="required">*</span></label>
                <input type="text" id="chk-address" name="address" placeholder="House/Flat No., Street, Estate" required autocomplete="street-address" />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label for="chk-city">City / Area <span class="required">*</span></label>
                  <input type="text" id="chk-city" name="city" placeholder="e.g. Ikeja, Lekki, Maitama" required />
                </div>

                <div class="form-group">
                  <label for="chk-state">State <span class="required">*</span></label>
                  <select id="chk-state" name="state" required>
                    <option value="">Select State</option>
                    ${NIGERIAN_STATES.map(st => `<option value="${st}">${st}</option>`).join('')}
                  </select>
                </div>
              </div>
            </form>

            <!-- Right: Order Summary -->
            <div class="checkout-summary-card">
              <h3 class="checkout-section-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                Order Summary
              </h3>

              <div class="checkout-items-list" id="checkout-items-list">
                <!-- Rendered dynamically -->
              </div>

              <div class="checkout-cost-breakdown">
                <div class="cost-row">
                  <span>Subtotal</span>
                  <span id="chk-subtotal-val">₦0</span>
                </div>
                <div class="cost-row">
                  <span>Delivery Fee</span>
                  <span id="chk-shipping-val">₦2,500</span>
                </div>
                <div class="cost-row total-row">
                  <span>Total Amount</span>
                  <span id="chk-total-val" class="chk-total-price">₦0</span>
                </div>
              </div>

              <div class="payment-trust-badge">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #10B981;"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>Secured by <strong>Paystack</strong>. Cards, Bank Transfer, USSD.</span>
              </div>

              <button type="button" class="btn btn-primary btn-lg checkout-pay-btn" id="checkout-submit-btn">
                <span id="checkout-btn-text">Pay with Paystack</span>
                <span id="checkout-btn-spinner" class="btn-spinner" style="display: none;"></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.backdrop);

    // Bind UI references
    this.closeBtn = this.backdrop.querySelector('#checkout-close-btn');
    this.submitBtn = this.backdrop.querySelector('#checkout-submit-btn');
    this.btnText = this.backdrop.querySelector('#checkout-btn-text');
    this.btnSpinner = this.backdrop.querySelector('#checkout-btn-spinner');
    this.errorBanner = this.backdrop.querySelector('#checkout-error-banner');
    this.itemsList = this.backdrop.querySelector('#checkout-items-list');
    this.subtotalEl = this.backdrop.querySelector('#chk-subtotal-val');
    this.shippingEl = this.backdrop.querySelector('#chk-shipping-val');
    this.totalEl = this.backdrop.querySelector('#chk-total-val');
    this.form = this.backdrop.querySelector('#checkout-delivery-form');

    this.bindEvents();
    this.populateSavedCustomer();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());

    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });

    this.submitBtn.addEventListener('click', () => this.handleSubmit());
  }

  populateSavedCustomer() {
    const saved = Storage.getLocal(SAVED_CUSTOMER_KEY);
    if (!saved) return;

    if (saved.fullName) this.form.querySelector('#chk-fullname').value = saved.fullName;
    if (saved.email) this.form.querySelector('#chk-email').value = saved.email;
    if (saved.phone) this.form.querySelector('#chk-phone').value = saved.phone;
    if (saved.address) this.form.querySelector('#chk-address').value = saved.address;
    if (saved.city) this.form.querySelector('#chk-city').value = saved.city;
    if (saved.state) this.form.querySelector('#chk-state').value = saved.state;
  }

  saveCustomerInputs(customer) {
    Storage.setLocal(SAVED_CUSTOMER_KEY, customer);
  }

  /**
   * Opens modal with cart or direct items
   * @param {Array} items
   * @param {boolean} [isDirectBuyNow=false]
   */
  open(items = [], isDirectBuyNow = false) {
    if (!items || items.length === 0) {
      showToast('Your bag is empty.', 'info');
      return;
    }

    this.items = items;
    this.isDirectBuyNow = isDirectBuyNow;
    this.hideError();
    this.renderSummary();

    this.backdrop.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    this.isOpen = true;
  }

  close() {
    this.backdrop.style.display = 'none';
    document.body.style.overflow = '';
    this.isOpen = false;
  }

  showError(message) {
    this.errorBanner.textContent = message;
    this.errorBanner.style.display = 'block';
  }

  hideError() {
    this.errorBanner.textContent = '';
    this.errorBanner.style.display = 'none';
  }

  renderSummary() {
    let subtotal = 0;

    this.itemsList.innerHTML = this.items.map(item => {
      const price = Number(item.price) || 0;
      const qty = item.quantity || 1;
      const lineTotal = price * qty;
      subtotal += lineTotal;

      return `
        <div class="checkout-item-row">
          <img src="${item.imageUrl}" alt="${item.name}" class="checkout-item-img" />
          <div class="checkout-item-info">
            <h4 class="checkout-item-title">${item.name}</h4>
            <div class="checkout-item-meta">
              <span>Qty: ${qty}</span>
              <span class="checkout-item-price">${formatNaira(price)}</span>
            </div>
          </div>
          <div class="checkout-item-total">
            ${formatNaira(lineTotal)}
          </div>
        </div>
      `;
    }).join('');

    const shippingFee = subtotal >= 100000 ? 0 : 2500;
    const total = subtotal + shippingFee;

    this.subtotalEl.textContent = formatNaira(subtotal);
    this.shippingEl.textContent = shippingFee === 0 ? 'FREE (Special Offer)' : formatNaira(shippingFee);
    if (shippingFee === 0) {
      this.shippingEl.style.color = '#10B981';
      this.shippingEl.style.fontWeight = '700';
    } else {
      this.shippingEl.style.color = '';
      this.shippingEl.style.fontWeight = '';
    }

    this.totalEl.textContent = formatNaira(total);
    this.btnText.textContent = `Pay ${formatNaira(total)} with Paystack`;
  }

  getCustomerFormData() {
    const fullName = this.form.querySelector('#chk-fullname').value.trim();
    const email = this.form.querySelector('#chk-email').value.trim();
    const phone = this.form.querySelector('#chk-phone').value.trim();
    const address = this.form.querySelector('#chk-address').value.trim();
    const city = this.form.querySelector('#chk-city').value.trim();
    const state = this.form.querySelector('#chk-state').value;

    return { fullName, email, phone, address, city, state };
  }

  validateForm(customer) {
    if (!customer.fullName || customer.fullName.length < 2) {
      this.showError('Please enter your full name.');
      this.form.querySelector('#chk-fullname').focus();
      return false;
    }
    if (!customer.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      this.showError('Please enter a valid email address to receive your order receipt.');
      this.form.querySelector('#chk-email').focus();
      return false;
    }
    if (!customer.phone || customer.phone.length < 7) {
      this.showError('Please enter a valid phone number for delivery coordination.');
      this.form.querySelector('#chk-phone').focus();
      return false;
    }
    if (!customer.address || customer.address.length < 5) {
      this.showError('Please enter your street address.');
      this.form.querySelector('#chk-address').focus();
      return false;
    }
    if (!customer.city || customer.city.length < 2) {
      this.showError('Please enter your city / delivery area.');
      this.form.querySelector('#chk-city').focus();
      return false;
    }
    if (!customer.state) {
      this.showError('Please select your state in Nigeria.');
      this.form.querySelector('#chk-state').focus();
      return false;
    }

    return true;
  }

  async handleSubmit() {
    if (this.isLoading) return;
    this.hideError();

    const customer = this.getCustomerFormData();
    if (!this.validateForm(customer)) return;

    // Check stock for each item before initiating payment
    for (const item of this.items) {
      const avail = productService.checkAvailability(item.id, item.quantity || 1);
      if (!avail.available) {
        this.showError(`"${item.name}" only has ${avail.stock} unit(s) left in stock. Please adjust your quantity.`);
        return;
      }
    }

    this.saveCustomerInputs(customer);

    this.isLoading = true;
    this.submitBtn.disabled = true;
    this.btnText.textContent = 'Securing Payment Session...';
    this.btnSpinner.style.display = 'inline-block';

    try {
      const orderPayload = {
        items: this.items.map(item => ({
          id: item.id,
          quantity: item.quantity || 1
        })),
        customer
      };

      const result = await orderService.createOrder(orderPayload);

      // If cart checkout (not single buy-now), clear bag
      if (!this.isDirectBuyNow) {
        cartService.clear();
      }

      showToast('Order created! Redirecting to secure checkout...', 'success');

      // Forward to Paystack authorization or sandbox verification
      if (result.authorizationUrl) {
        window.location.href = result.authorizationUrl;
      } else {
        window.location.href = `/order.html?orderId=${result.orderId}&reference=${result.paymentReference}`;
      }
    } catch (err) {
      console.error('Checkout error:', err);
      this.showError(err.message || 'Unable to initialize payment session. Please check your network and try again.');
      this.isLoading = false;
      this.submitBtn.disabled = false;
      this.renderSummary();
    }
  }
}

// Singleton helper
let checkoutModalInstance = null;
export function initCheckoutModal() {
  if (!checkoutModalInstance) {
    checkoutModalInstance = new CheckoutModal();
  }
  return checkoutModalInstance;
}
