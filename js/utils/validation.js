/**
 * SnapFind — Validation Utilities
 */

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

/**
 * Validates an uploaded image file against size and mime type constraints.
 * @param {File} file
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  // Type check
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    const ext = file.name ? file.name.split('.').pop()?.toUpperCase() : 'Unknown';
    return {
      valid: false,
      error: `Unsupported file format (${ext}). Please upload JPG, PNG, or WEBP.`
    };
  }

  // Size check
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeMb}MB). Maximum allowed size is 10MB.`
    };
  }

  return { valid: true };
}
