/**
 * SnapFind — Camera Modal Component
 * Live viewfinder, photo shutter snapshot, and device camera stream lifecycle.
 */
import { showToast } from './toast.js';

export class CameraModal {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.modalEl
   * @param {HTMLVideoElement} options.videoEl
   * @param {HTMLCanvasElement} options.canvasEl
   * @param {HTMLButtonElement} options.shutterBtnEl
   * @param {HTMLButtonElement} options.closeBtnEl
   * @param {Function} options.onCapture
   */
  constructor({ modalEl, videoEl, canvasEl, shutterBtnEl, closeBtnEl, onCapture }) {
    this.modalEl = modalEl;
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.shutterBtnEl = shutterBtnEl;
    this.closeBtnEl = closeBtnEl;
    this.onCapture = onCapture;

    this.mediaStream = null;
    this.bindEvents();
  }

  bindEvents() {
    if (this.closeBtnEl) {
      this.closeBtnEl.addEventListener('click', () => this.close());
    }

    if (this.modalEl) {
      this.modalEl.addEventListener('click', (e) => {
        if (e.target === this.modalEl) this.close();
      });
    }

    if (this.shutterBtnEl) {
      this.shutterBtnEl.addEventListener('click', () => this.takeSnapshot());
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalEl.classList.contains('is-open')) {
        this.close();
      }
    });
  }

  async open() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera capture is not supported in this browser.', 'error');
      return;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 960 }
        },
        audio: false
      });

      this.videoEl.srcObject = this.mediaStream;
      await this.videoEl.play();

      this.modalEl.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    } catch (err) {
      console.error('Camera access error:', err);
      let errorMsg = 'Could not access camera. Please check camera permissions.';
      if (err.name === 'NotAllowedError') {
        errorMsg = 'Camera permission was denied. Please allow camera access in your browser settings.';
      } else if (err.name === 'NotFoundError') {
        errorMsg = 'No camera device found on your system.';
      }
      showToast(errorMsg, 'error');
      this.close();
    }
  }

  takeSnapshot() {
    if (!this.videoEl || !this.videoEl.videoWidth) {
      showToast('Camera is not ready yet.', 'error');
      return;
    }

    const width = this.videoEl.videoWidth;
    const height = this.videoEl.videoHeight;

    this.canvasEl.width = width;
    this.canvasEl.height = height;

    const ctx = this.canvasEl.getContext('2d');
    ctx.drawImage(this.videoEl, 0, 0, width, height);

    const dataUrl = this.canvasEl.toDataURL('image/jpeg', 0.9);

    this.close();

    if (this.onCapture) {
      this.onCapture(dataUrl);
    }
  }

  close() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }

    this.modalEl.classList.remove('is-open');
    document.body.style.overflow = '';
  }
}
