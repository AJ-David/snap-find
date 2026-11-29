/**
 * SnapFind — Homepage Controller
 * Manages search-first visual discovery, upload zone, camera capture, and inspiration gallery.
 */
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { UploadZone } from '../components/upload-zone.js';
import { ImagePreview } from '../components/image-preview.js';
import { CameraModal } from '../components/camera-modal.js';
import { showToast } from '../components/toast.js';
import { Storage } from '../utils/storage.js';

// Curated inspiration sample images across diverse categories with high-quality real images
export const INSPIRATION_SAMPLES = [
  {
    id: 'insp-1',
    name: 'Minimalist Leather Sneakers',
    category: 'Footwear',
    imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Footwear',
      productType: 'Sneakers',
      colors: ['White', 'Beige'],
      style: 'Minimalist',
      material: 'Leather',
      pattern: 'Solid'
    }
  },
  {
    id: 'insp-2',
    name: 'Wireless Studio Headphones',
    category: 'Electronics',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Electronics',
      productType: 'Headphones',
      colors: ['Black', 'Gold'],
      style: 'Modern',
      material: 'Metal & Matte Plastic',
      pattern: 'Solid'
    }
  },
  {
    id: 'insp-3',
    name: 'Tailored Linen Overshirt',
    category: 'Fashion',
    imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Fashion',
      productType: 'Shirt',
      colors: ['Olive Green', 'Earthy Brown'],
      style: 'Casual Chic',
      material: 'Linen',
      pattern: 'Textured'
    }
  },
  {
    id: 'insp-4',
    name: 'Minimalist Chronograph Watch',
    category: 'Accessories',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Accessories',
      productType: 'Watch',
      colors: ['Silver', 'White'],
      style: 'Contemporary',
      material: 'Stainless Steel',
      pattern: 'Metallic'
    }
  },
  {
    id: 'insp-5',
    name: 'Mid-Century Wooden Accent Chair',
    category: 'Furniture',
    imageUrl: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Furniture',
      productType: 'Armchair',
      colors: ['Oak Wood', 'Charcoal'],
      style: 'Mid-Century Modern',
      material: 'Solid Wood & Fabric',
      pattern: 'Woven'
    }
  },
  {
    id: 'insp-6',
    name: 'Hydrating Botanical Glow Serum',
    category: 'Beauty',
    imageUrl: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    attributes: {
      category: 'Beauty',
      productType: 'Skincare Serum',
      colors: ['Amber', 'White'],
      style: 'Clean Beauty',
      material: 'Glass Dropper Bottle',
      pattern: 'Minimalist Label'
    }
  }
];

function initHomePage() {
  renderNavbar('home');
  renderFooter();

  // Elements
  const dropzoneEl = document.getElementById('upload-dropzone');
  const fileInputEl = document.getElementById('file-input');
  const browseBtnEl = document.getElementById('btn-browse-trigger');
  const cameraBtnEl = document.getElementById('btn-camera-trigger');

  const previewContainerEl = document.getElementById('upload-preview-container');
  const previewImgEl = document.getElementById('preview-image');
  const replaceBtnEl = document.getElementById('btn-replace-image');
  const clearBtnEl = document.getElementById('btn-clear-image');
  const searchBtnEl = document.getElementById('btn-start-search');

  const cameraModalEl = document.getElementById('camera-modal');
  const cameraVideoEl = document.getElementById('camera-video');
  const cameraCanvasEl = document.getElementById('camera-canvas');
  const cameraShutterBtn = document.getElementById('camera-shutter-btn');
  const cameraCloseBtn = document.getElementById('camera-modal-close');

  const inspirationGridEl = document.getElementById('inspiration-grid');

  let activeDataUrl = null;
  let activeAttributes = null;
  let activeQueryName = '';

  // Initialize Components
  const uploadZone = new UploadZone({
    dropzoneEl,
    fileInputEl,
    browseBtnEl,
    onImageSelected: (file, dataUrl) => {
      activeDataUrl = dataUrl;
      activeAttributes = null;
      activeQueryName = file?.name ? file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') : '';
      uploadZone.hide();
      imagePreview.show(dataUrl);
      showToast('Image loaded! Click "Search Visually" to discover matches.', 'success');
    }
  });

  const imagePreview = new ImagePreview({
    containerEl: previewContainerEl,
    imageEl: previewImgEl,
    replaceBtnEl,
    clearBtnEl,
    searchBtnEl,
    onReplace: () => {
      fileInputEl.click();
    },
    onClear: () => {
      activeDataUrl = null;
      activeAttributes = null;
      activeQueryName = '';
      uploadZone.show();
    },
    onSearch: (dataUrl) => {
      executeVisualSearch(dataUrl, activeAttributes, activeQueryName);
    }
  });

  const cameraModal = new CameraModal({
    modalEl: cameraModalEl,
    videoEl: cameraVideoEl,
    canvasEl: cameraCanvasEl,
    shutterBtnEl: cameraShutterBtn,
    closeBtnEl: cameraCloseBtn,
    onCapture: (capturedDataUrl) => {
      activeDataUrl = capturedDataUrl;
      activeAttributes = null;
      uploadZone.hide();
      imagePreview.show(capturedDataUrl);
      showToast('Photo captured! Ready for visual search.', 'success');
    }
  });

  if (cameraBtnEl) {
    cameraBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      cameraModal.open();
    });
  }

  // Render Inspiration Gallery
  if (inspirationGridEl) {
    inspirationGridEl.innerHTML = INSPIRATION_SAMPLES.map(sample => `
      <div class="inspiration-card" data-id="${sample.id}" role="button" tabindex="0" aria-label="Search with ${sample.name}">
        <div class="inspiration-img-wrap">
          <img src="${sample.imageUrl}" alt="${sample.name}" class="inspiration-img" loading="lazy" />
          <div class="inspiration-hover-overlay">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
        </div>
        <div class="inspiration-info">
          <div class="inspiration-category">${sample.category}</div>
          <div class="inspiration-action">Snap this →</div>
        </div>
      </div>
    `).join('');

    inspirationGridEl.addEventListener('click', (e) => {
      const card = e.target.closest('.inspiration-card');
      if (!card) return;

      const sampleId = card.dataset.id;
      const sample = INSPIRATION_SAMPLES.find(s => s.id === sampleId);
      if (sample) {
        // Direct search with inspiration item
        activeDataUrl = sample.imageUrl;
        activeAttributes = sample.attributes;
        uploadZone.hide();
        imagePreview.show(sample.imageUrl);
        executeVisualSearch(sample.imageUrl, sample.attributes, sample.name);
      }
    });
  }

  function executeVisualSearch(imageUrl, attributes = null, queryName = '') {
    imagePreview.setSearching(true);

    // Save temporary search payload into sessionStorage
    Storage.setSession('snapfind_active_search', {
      searchId: 'srch_' + Date.now(),
      imageUrl: imageUrl,
      queryName: queryName,
      detectedAttributes: attributes,
      timestamp: Date.now()
    });

    // Navigate to results page
    setTimeout(() => {
      window.location.href = 'results.html';
    }, 450);
  }
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomePage);
} else {
  initHomePage();
}
