/**
 * SnapFind — Footer Component
 * Clean, minimalist brand footer
 */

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
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">Platform</h4>
            <ul class="footer-links">
              <li><a href="index.html#how-it-works" class="footer-link">How It Works</a></li>
              <li><a href="results.html?category=Fashion" class="footer-link">Fashion Discovery</a></li>
              <li><a href="results.html?category=Electronics" class="footer-link">Tech & Gadgets</a></li>
            </ul>
          </div>

          <div>
            <h4 class="footer-heading">About</h4>
            <ul class="footer-links">
              <li><a href="index.html#about" class="footer-link">About SnapFind</a></li>
              <li><a href="index.html#contact" class="footer-link">Contact Support</a></li>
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
            <a href="javascript:void(0)">Privacy Policy</a>
            <span>•</span>
            <a href="javascript:void(0)">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  `;
}
