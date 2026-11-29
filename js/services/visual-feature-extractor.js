/**
 * SnapFind — Unified Visual Feature Extractor
 * Maps images and catalog products into the SAME standardized 16-dimensional feature vector space.
 * 
 * Dimensions:
 * [0] Red Channel Dominance (0..1)
 * [1] Green Channel Dominance (0..1)
 * [2] Blue Channel Dominance (0..1)
 * [3] Overall Luminance / Brightness (0..1)
 * [4] Color Saturation / Vibrancy (0..1)
 * [5] Color Temperature / Warmth vs Coolness (0..1)
 * [6] Luminance Contrast / Dispersion (0..1)
 * [7] Geometry / Aspect Ratio Indicator (0..1)
 * [8] Edge Density & Contour Complexity (0..1)
 * [9] High-Key Light Tone Weight (0..1)
 * [10] Low-Key Dark Tone Weight (0..1)
 * [11] Earth / Brown / Wood Tone Weight (0..1)
 * [12] Vivid Hue Saturation Weight (0..1)
 * [13] Vertical Spatial Weight (Top vs Bottom balance) (0..1)
 * [14] Center-Weighted Subject Prominence (0..1)
 * [15] Palette Homogeneity / Clean Minimal Tone (0..1)
 */

export const COLOR_HEX_MAP = {
  'white': [0.95, 0.95, 0.95],
  'off-white': [0.92, 0.90, 0.86],
  'cream': [0.95, 0.92, 0.82],
  'beige': [0.88, 0.82, 0.72],
  'sand': [0.86, 0.78, 0.62],
  'oatmeal': [0.85, 0.80, 0.75],
  'black': [0.10, 0.10, 0.10],
  'charcoal': [0.22, 0.24, 0.26],
  'grey': [0.55, 0.55, 0.55],
  'slate grey': [0.42, 0.46, 0.52],
  'heather grey': [0.65, 0.65, 0.66],
  'pastel grey': [0.80, 0.82, 0.85],
  'brown': [0.48, 0.28, 0.16],
  'tan': [0.72, 0.52, 0.32],
  'cognac brown': [0.55, 0.32, 0.15],
  'warm brown': [0.52, 0.30, 0.18],
  'earthy brown': [0.45, 0.30, 0.18],
  'walnut': [0.35, 0.22, 0.14],
  'oak wood': [0.68, 0.50, 0.32],
  'red': [0.85, 0.18, 0.18],
  'orange': [0.92, 0.48, 0.15],
  'sunset orange': [0.90, 0.42, 0.20],
  'gold': [0.88, 0.72, 0.25],
  'brass': [0.78, 0.68, 0.32],
  'yellow': [0.92, 0.85, 0.20],
  'green': [0.20, 0.68, 0.32],
  'olive green': [0.42, 0.48, 0.22],
  'forest green': [0.15, 0.42, 0.22],
  'sage green': [0.55, 0.65, 0.52],
  'teal': [0.12, 0.55, 0.52],
  'cyan': [0.15, 0.75, 0.85],
  'blue': [0.18, 0.42, 0.85],
  'navy blue': [0.10, 0.18, 0.42],
  'sky blue': [0.45, 0.72, 0.92],
  'deep indigo': [0.12, 0.15, 0.38],
  'silver': [0.78, 0.80, 0.82],
  'clear': [0.85, 0.88, 0.90],
  'soft pink': [0.92, 0.75, 0.82],
  'frosted white': [0.90, 0.92, 0.95],
  'champagne': [0.90, 0.85, 0.72],
  'amber': [0.85, 0.55, 0.18]
};

/**
 * Normalizes an array of numbers to unit length: sqrt(sum(v_i^2)) = 1
 * @param {number[]} vector
 * @returns {number[]}
 */
export function normalizeVector(vector) {
  if (!vector || vector.length === 0) return new Array(16).fill(0.25);
  const sumSquares = vector.reduce((acc, val) => acc + (val * val), 0);
  const norm = Math.sqrt(sumSquares) || 1;
  return vector.map(v => +(v / norm).toFixed(5));
}

/**
 * Derives a standardized 16-D visual embedding vector from structured product attributes
 * @param {Object} product
 * @returns {number[]} 16-D unit vector
 */
export function computeProductFeatureVector(product) {
  const colors = Array.isArray(product.colors) ? product.colors : ['Neutral'];
  let rSum = 0, gSum = 0, bSum = 0, colorCount = 0;

  for (const cName of colors) {
    const key = cName.toLowerCase().trim();
    const rgb = COLOR_HEX_MAP[key] || [0.6, 0.6, 0.6];
    rSum += rgb[0];
    gSum += rgb[1];
    bSum += rgb[2];
    colorCount++;
  }

  const r = rSum / Math.max(colorCount, 1);
  const g = gSum / Math.max(colorCount, 1);
  const b = bSum / Math.max(colorCount, 1);

  // Luminance: 0.299*R + 0.587*G + 0.114*B
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  // Saturation: max - min
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
  // Warmth: (R - B + 1) / 2
  const warmth = (r - b + 1) / 2;

  // Category geometry & aspect ratio signatures
  // Footwear = horizontal low (0.75), Watches/Jewelry = square (0.50), Apparel/Coat = vertical (0.35), Furniture = balanced (0.55)
  let aspectSig = 0.50;
  let complexity = 0.40;

  const cat = (product.category || '').toLowerCase();
  if (cat.includes('footwear')) {
    aspectSig = 0.72; // wider than tall
    complexity = 0.55;
  } else if (cat.includes('fashion')) {
    aspectSig = 0.38; // taller than wide
    complexity = 0.45;
  } else if (cat.includes('electronics')) {
    aspectSig = 0.52;
    complexity = 0.65;
  } else if (cat.includes('accessories')) {
    aspectSig = 0.50;
    complexity = 0.58;
  } else if (cat.includes('furniture')) {
    aspectSig = 0.58;
    complexity = 0.50;
  } else if (cat.includes('beauty')) {
    aspectSig = 0.40;
    complexity = 0.35;
  }

  // Tones
  const isLight = lum > 0.70 ? 0.90 : 0.15;
  const isDark = lum < 0.30 ? 0.90 : 0.15;
  const isEarth = (r > g && g > b && sat > 0.2 && sat < 0.7) ? 0.85 : 0.15;
  const isVivid = sat > 0.5 ? 0.85 : 0.15;
  const contrast = (isLight > 0.5 || isDark > 0.5) ? 0.75 : 0.45;
  const homogeneity = (product.pattern || '').toLowerCase().includes('solid') ? 0.85 : 0.45;

  const vector = [
    r,                     // [0] Red Dominance
    g,                     // [1] Green Dominance
    b,                     // [2] Blue Dominance
    lum,                   // [3] Luminance
    sat,                   // [4] Saturation
    warmth,                // [5] Warmth
    contrast,              // [6] Contrast
    aspectSig,             // [7] Aspect Ratio
    complexity,            // [8] Edge Complexity
    isLight,               // [9] Light Tone
    isDark,                // [10] Dark Tone
    isEarth,               // [11] Earth / Wood Tone
    isVivid,               // [12] Vivid Saturation
    0.50,                  // [13] Vertical Spatial
    0.65,                  // [14] Center Focus
    homogeneity            // [15] Homogeneity
  ];

  return normalizeVector(vector);
}

/**
 * Extracts the 16-D visual feature vector from an image using client canvas
 * @param {string} dataUrl
 * @returns {Promise<number[]>} 16-D unit vector
 */
export function extractImageVisualFeatures(dataUrl) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      return resolve(new Array(16).fill(0.25));
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, size, size);

      let imgData;
      try {
        imgData = ctx.getImageData(0, 0, size, size).data;
      } catch (err) {
        return resolve(new Array(16).fill(0.25));
      }

      const totalPixels = size * size;
      let rSum = 0, gSum = 0, bSum = 0;
      let lightPixels = 0, darkPixels = 0, earthPixels = 0, vividPixels = 0;
      let fgR = 0, fgG = 0, fgB = 0, fgCount = 0;
      let fgLight = 0, fgDark = 0, fgEarth = 0, fgVivid = 0;
      let topLum = 0, bottomLum = 0, centerLum = 0;
      const luminances = [];

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          const r = imgData[idx] / 255;
          const g = imgData[idx + 1] / 255;
          const b = imgData[idx + 2] / 255;

          rSum += r;
          gSum += g;
          bSum += b;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          luminances.push(lum);

          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

          if (lum > 0.75) lightPixels++;
          if (lum < 0.25) darkPixels++;
          if (r > g && g > b && sat > 0.2 && sat < 0.7) earthPixels++;
          if (sat > 0.45) vividPixels++;

          const isBg = (r > 0.91 && g > 0.91 && b > 0.91);
          if (!isBg) {
            fgR += r;
            fgG += g;
            fgB += b;
            fgCount++;
            if (lum > 0.70) fgLight++;
            if (lum < 0.25) fgDark++;
            if (r > g && g > b && sat > 0.2 && sat < 0.7) fgEarth++;
            if (sat > 0.45) fgVivid++;
          }

          if (y < size / 2) topLum += lum;
          else bottomLum += lum;

          if (x >= size / 4 && x <= (3 * size) / 4 && y >= size / 4 && y <= (3 * size) / 4) {
            centerLum += lum;
          }
        }
      }

      // If there is an isolated foreground subject occupying > 5% of the frame against a white studio background,
      // base color and tone dimensions on the actual product subject rather than white background contamination.
      const hasStudioBg = fgCount >= (totalPixels * 0.05) && fgCount <= (totalPixels * 0.92);
      const effectiveCount = hasStudioBg ? fgCount : totalPixels;

      const meanR = (hasStudioBg ? fgR : rSum) / effectiveCount;
      const meanG = (hasStudioBg ? fgG : gSum) / effectiveCount;
      const meanB = (hasStudioBg ? fgB : bSum) / effectiveCount;
      const meanLum = 0.299 * meanR + 0.587 * meanG + 0.114 * meanB;

      const maxC = Math.max(meanR, meanG, meanB);
      const minC = Math.min(meanR, meanG, meanB);
      const meanSat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      const warmth = (meanR - meanB + 1) / 2;

      // Contrast: standard deviation of luminance
      let varianceSum = 0;
      for (const l of luminances) {
        varianceSum += (l - meanLum) * (l - meanLum);
      }
      const contrast = Math.min(1, Math.sqrt(varianceSum / totalPixels) * 2);

      // Aspect ratio of source image
      const rawAspect = (img.naturalWidth || size) / ((img.naturalWidth || size) + (img.naturalHeight || size));

      // Edge complexity: adjacent pixel luminance deltas
      let edgeSum = 0;
      for (let i = 0; i < luminances.length - 1; i++) {
        edgeSum += Math.abs(luminances[i] - luminances[i + 1]);
      }
      const complexity = Math.min(1, (edgeSum / totalPixels) * 4);

      // Tone weights aligned with computeProductFeatureVector
      const isLight = hasStudioBg
        ? ((fgLight / fgCount > 0.35 || meanLum > 0.70) ? 0.90 : 0.15)
        : (lightPixels / totalPixels);
      const isDark = hasStudioBg
        ? ((fgDark / fgCount > 0.35 || meanLum < 0.30) ? 0.90 : 0.15)
        : (darkPixels / totalPixels);
      const isEarth = hasStudioBg
        ? ((fgEarth / fgCount > 0.25) ? 0.85 : 0.15)
        : (earthPixels / totalPixels);
      const isVivid = hasStudioBg
        ? ((fgVivid / fgCount > 0.25) ? 0.85 : 0.15)
        : (vividPixels / totalPixels);
      const verticalBalance = topLum / Math.max(topLum + bottomLum, 1);
      const centerFocus = centerLum / (totalPixels / 4);
      const homogeneity = Math.max(0, 1 - contrast);

      const vector = [
        meanR,
        meanG,
        meanB,
        meanLum,
        meanSat,
        warmth,
        contrast,
        rawAspect,
        complexity,
        isLight,
        isDark,
        isEarth,
        isVivid,
        verticalBalance,
        centerFocus,
        homogeneity
      ];

      resolve(normalizeVector(vector));
    };

    img.onerror = () => {
      resolve(new Array(16).fill(0.25));
    };

    img.src = dataUrl;
  });
}
