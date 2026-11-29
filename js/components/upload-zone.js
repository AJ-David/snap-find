/**
 * SnapFind — Upload Zone Component
 * Handles drag-and-drop, file selection, validation, and user feedback.
 */
import { ImageService } from '../services/image-service.js';
import { showToast } from './toast.js';

export class UploadZone {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.dropzoneEl
   * @param {HTMLInputElement} options.fileInputEl
   * @param {HTMLButtonElement} options.browseBtnEl
   * @param {Function} options.onImageSelected
   */
  constructor({ dropzoneEl, fileInputEl, browseBtnEl, onImageSelected }) {
    this.dropzoneEl = dropzoneEl;
    this.fileInputEl = fileInputEl;
    this.browseBtnEl = browseBtnEl;
    this.onImageSelected = onImageSelected;

    this.bindEvents();
  }

  bindEvents() {
    if (!this.dropzoneEl) return;

    // Browse button triggers file input
    if (this.browseBtnEl) {
      this.browseBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.fileInputEl.click();
      });
    }

    // Dropzone click triggers file input unless clicked child is already a button or input
    this.dropzoneEl.addEventListener('click', (e) => {
      if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
        this.fileInputEl.click();
      }
    });

    // File input change
    this.fileInputEl.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        this.processFile(file);
      }
    });

    // Drag and Drop
    ['dragenter', 'dragover'].forEach(eventName => {
      this.dropzoneEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.dropzoneEl.classList.add('drag-active');
      });
    });

    ['dragleave', 'dragend'].forEach(eventName => {
      this.dropzoneEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.dropzoneEl.classList.remove('drag-active');
      });
    });

    this.dropzoneEl.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dropzoneEl.classList.remove('drag-active');

      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) {
        this.processFile(files[0]);
      }
    });
  }

  async processFile(file) {
    try {
      const dataUrl = await ImageService.readAndCompressImage(file);
      if (this.onImageSelected) {
        this.onImageSelected(file, dataUrl);
      }
    } catch (err) {
      showToast(err.message || 'Invalid image selection.', 'error');
      this.resetInput();
    }
  }

  resetInput() {
    if (this.fileInputEl) {
      this.fileInputEl.value = '';
    }
  }

  hide() {
    this.dropzoneEl.style.display = 'none';
  }

  show() {
    this.dropzoneEl.style.display = 'flex';
    this.resetInput();
  }
}
