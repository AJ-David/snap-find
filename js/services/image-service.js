/**
 * SnapFind — Image Service
 * Image handling, resizing, client validation, and camera stream control.
 */
import { validateImageFile } from '../utils/validation.js';

export const ImageService = {
  /**
   * Reads a File as Data URL with optional downscaling for fast AI transmission
   * @param {File|Blob} file
   * @param {number} maxDimension
   * @returns {Promise<string>} Data URL
   */
  readAndCompressImage(file, maxDimension = 960) {
    return new Promise((resolve, reject) => {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        return reject(new Error(validation.error));
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to load image for processing.'));
        img.onload = () => {
          let { width, height } = img;

          // Only downscale if larger than maxDimension
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Export as JPEG with 0.82 quality for optimal size / vision detail balance
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve(compressedDataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  /**
   * Fetches an image URL and converts to Data URL (for inspiration samples)
   * @param {string} url
   * @returns {Promise<string>}
   */
  async urlToDataUrl(url) {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return await this.readAndCompressImage(blob);
    } catch (e) {
      console.warn('Could not fetch external image as blob, using URL directly:', e);
      return url;
    }
  }
};
