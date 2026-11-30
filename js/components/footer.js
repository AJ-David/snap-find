/**
 * SnapFind — Footer Component
 * Clean, minimalist brand footer with interactive informational modals
 * for Privacy Policy, Terms of Service, About, and Contact Support.
 */

const MODAL_CONTENT = {
  about: {
    title: 'About SnapFind',
    content: `
      <p style="margin-bottom: 14px; line-height: 1.6;">
        <strong>SnapFind</strong> is an AI-powered visual shopping discovery platform built for modern shoppers in Nigeria and across the globe.
      </p>
      <p style="margin-bottom: 14px; line-height: 1.6;">
        Instead of struggling with ambiguous text keywords, SnapFind allows you to photograph or upload any product you admire in real life or online. Leveraging Google Gemini 1.5 multimodal vision and high-dimensional visual feature embeddings, SnapFind analyzes the color harmony, silhouette, materials, and aesthetic style to find identical and visually compatible items from catalog inventory.
      </p>
      <p style="line-height: 1.6;">
        Our mission is to make visual commerce effortless, accurate, and transparent with native Nigerian Naira (₦ NGN) pricing and verified Paystack payments.
      </p>
    `
  },
  contact: {
    title: 'Contact Support & Help Desk',
    content: `
      <p style="margin-bottom: 14px; line-height: 1.6;">
        Need help with an order, payment verification, or catalogue inquiry? Our support team is ready to assist you.
      </p>
      <div style="background: var(--bg-secondary, #F9FAFB); padding: 16px; border-radius: 8px; margin-bottom: 14px; line-height: 1.8;">
        <div><strong>Email:</strong> support@snapfind.ng</div>
        <div><strong>Hotline / WhatsApp:</strong> +234 (0) 800-SNAP-FIND</div>
        <div><strong>Operational Hours:</strong> Mon – Sat: 8:00 AM – 7:00 PM (WAT)</div>
        <div><strong>Headquarters:</strong> Victoria Island, Lagos, Nigeria</div>
      </div>
      <p style="line-height: 1.6; font-size: 0.875rem; color: var(--text-secondary, #6B7280);">
        For order delivery tracking, you can track live status directly at our <a href="order.html" style="color: var(--accent-primary, #2563EB); font-weight: 600;">Order Tracking Portal</a>.
      </p>
    `
  },
  privacy: {
    title: 'Privacy Policy & NDPR Compliance',
    content: `
      <p style="margin-bottom: 12px; line-height: 1.6;">
        SnapFind is committed to protecting your personal data in full compliance with the Nigeria Data Protection Regulation (NDPR) and international privacy standards.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">1. Data We Collect</h4>
      <p style="margin-bottom: 12px; line-height: 1.6;">
        We collect photos uploaded for visual search (processed ephemerally by Gemini AI), customer delivery coordinates (name, email, phone, address, state), and transaction reference IDs.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">2. Payment Security</h4>
      <p style="margin-bottom: 12px; line-height: 1.6;">
        Payment transactions are processed directly by Paystack through PCI-DSS Level 1 certified infrastructure. SnapFind never stores your credit card numbers or banking PINs.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">3. Data Retention</h4>
      <p style="line-height: 1.6;">
        Your order receipts and tracking history remain accessible to you using your confidential Order ID and email address. You may request data deletion at privacy@snapfind.ng.
      </p>
    `
  },
  terms: {
    title: 'Terms of Service',
    content: `
      <p style="margin-bottom: 12px; line-height: 1.6;">
        By accessing and purchasing through SnapFind, you agree to these Terms of Service.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">1. Currency & Pricing</h4>
      <p style="margin-bottom: 12px; line-height: 1.6;">
        All product prices are quoted in Nigerian Naira (₦ NGN). Prices are authoritative and verified server-side prior to order creation.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">2. Delivery & Fulfillment</h4>
      <p style="margin-bottom: 12px; line-height: 1.6;">
        Orders are delivered nationwide across Nigeria within 2 to 5 business days. Flat delivery is ₦2,500, with complimentary free shipping on orders above ₦100,000.
      </p>
      <h4 style="font-size: 0.875rem; font-weight: 700; margin: 12px 0 6px 0;">3. Returns & Refunds</h4>
      <p style="line-height: 1.6;">
        If a delivered item has a factory defect or does not match its catalog specifications, you are entitled to a full refund or exchange within 7 days of delivery.
      </p>
    `
  }
};

let modalBackdrop = null;

function showInfoModal(key) {
  const info = MODAL_CONTENT[key];
  if (!info) return;

  if (!modalBackdrop) {
    modalBackdrop = document.createElement('div');
    modalBackdrop.className = 'modal-backdrop';
    modalBackdrop.style.zIndex = '1100';
    document.body.appendChild(modalBackdrop);
  }

  modalBackdrop.innerHTML = `
    <div class="modal-dialog" style="max-width: 540px; width: 92%;" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3 class="modal-title" style="font-size: 1.125rem;">${info.title}</h3>
        <button type="button" class="modal-close-btn" id="info-modal-close" aria-label="Close dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body" style="font-size: 0.875rem; color: var(--text-primary, #111827); padding: 20px 24px;">
        ${info.content}
      </div>
      <div class="modal-footer" style="padding: 14px 24px; border-top: 1px solid var(--border-color, #E5E7EB); text-align: right;">
        <button type="button" class="btn btn-secondary" id="info-modal-ok">Close</button>
      </div>
    </div>
  `;

  modalBackdrop.classList.add('is-open');
  document.body.style.overflow = 'hidden';

  const closeFn = () => {
    modalBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  modalBackdrop.querySelector('#info-modal-close').addEventListener('click', closeFn);
  modalBackdrop.querySelector('#info-modal-ok').addEventListener('click', closeFn);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeFn();
  });
}

export function renderFooter() {
  const mount = document.getElementById('footer-mount');
  if (!mount) return;

  const currentYear = new Date().getFullYear();

  mount.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <a href="index.html" class="brand-logo">
              <div class="brand-icon-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </div>
              <span>SnapFind<span class="accent-dot">.</span></span>
            </a>
            <p class="footer-tagline">
              Find anything. Just snap it. Multimodal visual discovery and AI-powered product matching for modern shoppers.
            </p>
          </div>

          <div>
            <h4 class="footer-heading">Product</h4>
            <ul class="footer-links">
              <li><a href="index.html" class="footer-link">Visual Search</a></li>
              <li><a href="results.html" class="footer-link">Explore Catalog</a></li>
              <li><a href="index.html#inspiration" class="footer-link">Inspiration Gallery</a></li>
              <li><a href="order.html" class="footer-link">Track Your Order</a></li>
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">Platform</h4>
            <ul class="footer-links">
              <li><a href="index.html#how-it-works" class="footer-link">How It Works</a></li>
              <li><a href="results.html?category=Fashion" class="footer-link">Fashion Discovery</a></li>
              <li><a href="results.html?category=Electronics" class="footer-link">Tech & Gadgets</a></li>
              <li><a href="results.html?category=Footwear" class="footer-link">Footwear & Sneakers</a></li>
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">About</h4>
            <ul class="footer-links">
              <li><a href="javascript:void(0)" class="footer-link" data-info="about">About SnapFind</a></li>
              <li><a href="javascript:void(0)" class="footer-link" data-info="contact">Contact Support</a></li>
              <li><a href="javascript:void(0)" class="footer-link" onclick="window.scrollTo({top: 0, behavior: 'smooth'})">Back to Top ↑</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <div>
            © ${currentYear} SnapFind Inc. Built with Google Gemini & Firebase. All rights reserved.
          </div>
          <div class="footer-bottom-links">
            <span>Nigeria (₦ NGN)</span>
            <span>•</span>
            <a href="javascript:void(0)" data-info="privacy">Privacy Policy</a>
            <span>•</span>
            <a href="javascript:void(0)" data-info="terms">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  `;

  // Attach interactive listeners for info modals
  mount.querySelectorAll('[data-info]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showInfoModal(el.dataset.info);
    });
  });
}
