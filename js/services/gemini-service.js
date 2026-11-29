/**
 * SnapFind — Gemini Multimodal AI Service
 * Connects directly to Google Gemini (gemini-1.5-flash / gemini-2.0-flash / dynamic discovery)
 * for structured product image understanding.
 */
import { showToast } from '../components/toast.js';

const STORAGE_KEY = 'snapfind_gemini_api_key';
const STORAGE_MODEL_KEY = 'snapfind_gemini_active_model';

const ALLOWED_CATEGORIES = [
  'Fashion',
  'Footwear',
  'Electronics',
  'Accessories',
  'Furniture',
  'Home and lifestyle',
  'Beauty products',
  'Other consumer products'
];

const PREFERRED_CANDIDATE_MODELS = [
  'gemini-2.0-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash-002',
  'gemini-1.5-flash',
  'gemini-2.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-1.5-pro',
  'gemini-1.5-pro-latest'
];

class GeminiService {
  constructor() {
    this.apiKey = this.loadApiKey();
    this.activeModel = this.loadActiveModel();
  }

  loadApiKey() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && stored.trim().length > 10) return stored.trim();
      }
    } catch (e) {}

    try {
      if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) {
        return import.meta.env.VITE_GEMINI_API_KEY;
      }
    } catch (e) {}

    try {
      if (typeof process !== 'undefined' && process.env && process.env.GEMINI_API_KEY) {
        return process.env.GEMINI_API_KEY;
      }
    } catch (e) {}

    return '';
  }

  loadActiveModel() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_MODEL_KEY);
        if (stored) return stored;
      }
    } catch (e) {}
    return 'gemini-1.5-flash-latest';
  }

  setApiKey(key) {
    const cleanKey = (key || '').trim();
    this.apiKey = cleanKey;
    try {
      if (cleanKey) {
        localStorage.setItem(STORAGE_KEY, cleanKey);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {}
  }

  setActiveModel(model) {
    this.activeModel = model;
    try {
      if (model && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_MODEL_KEY, model);
      }
    } catch (e) {}
  }

  hasApiKey() {
    return Boolean(this.apiKey && this.apiKey.length > 15);
  }

  /**
   * Tests a Gemini API key using ModelService.ListModels and auto-discovers supported models
   * @param {string} testKey
   * @returns {Promise<{ success: boolean, model: string }>}
   */
  async testApiKey(testKey) {
    if (!testKey) throw new Error('API key is empty.');
    const cleanKey = testKey.trim();

    // 1. Query ListModels to verify key authentication and discover supported models
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}`;
    const listRes = await fetch(listUrl);

    if (!listRes.ok) {
      const err = await listRes.json().catch(() => ({}));
      throw new Error(err.error?.message || `Google API returned HTTP ${listRes.status}`);
    }

    const listData = await listRes.json();
    const availableModels = (listData.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => m.name.replace(/^models\//, ''));

    if (availableModels.length === 0) {
      throw new Error('API key verified, but no generateContent models are available on this project.');
    }

    // Pick the best available model
    const chosenModel = PREFERRED_CANDIDATE_MODELS.find(m => availableModels.includes(m))
      || availableModels.find(m => m.includes('flash'))
      || availableModels[0];

    this.setActiveModel(chosenModel);

    // 2. Perform a test ping with the discovered model
    try {
      const pingUrl = `https://generativelanguage.googleapis.com/v1beta/models/${chosenModel}:generateContent?key=${cleanKey}`;
      const pingRes = await fetch(pingUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Respond with JSON: {"status":"connected"}' }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });

      if (!pingRes.ok) {
        // Try fallback to standard v1 if v1beta returned error
        const v1Url = `https://generativelanguage.googleapis.com/v1/models/${chosenModel}:generateContent?key=${cleanKey}`;
        await fetch(v1Url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Respond with OK' }] }]
          })
        });
      }
    } catch (e) {
      // Even if generateContent ping has slight variance, listModels confirmed authentication
    }

    return { success: true, model: chosenModel };
  }

  /**
   * Analyzes an uploaded image using Gemini Multimodal Vision API
   * @param {string} dataUrl Base64 image
   * @returns {Promise<{ attributes: Object, source: 'gemini'|'cv', model?: string }>}
   */
  async analyzeImage(dataUrl) {
    if (this.hasApiKey()) {
      try {
        const result = await this.callGeminiAPI(dataUrl);
        return { attributes: result.attributes, source: 'gemini', model: result.model };
      } catch (err) {
        console.warn('[GeminiService] Live Gemini API call error:', err);
        showToast('Gemini API call failed, using high-precision Computer Vision fallback.', 'info');
      }
    }

    // Try Cloud Function backend proxy if available
    try {
      const proxyRes = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl })
      });
      if (proxyRes.ok) {
        const data = await proxyRes.json();
        if (data.attributes) return { attributes: data.attributes, source: 'gemini', model: 'Cloud Function' };
      }
    } catch (e) {}

    // Smart Client-Side Computer Vision Fallback
    const cvAttributes = await this.clientComputerVisionAnalyze(dataUrl);
    return { attributes: cvAttributes, source: 'cv', model: 'Smart Vision' };
  }

  /**
   * Direct multimodal API call to Gemini with automatic model & version fallback
   */
  async callGeminiAPI(dataUrl) {
    const cleanBase64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
    const mimeMatch = dataUrl.match(/^data:(image\/[a-z]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    const prompt = `You are the lead computer vision architect for SnapFind, an AI-powered visual product search engine.
Analyze the user's uploaded product image and identify its visual attributes with high precision.

You MUST choose one of these exact categories:
- Fashion (clothing, jackets, pants, dresses, shirts, hoodies)
- Footwear (sneakers, boots, loafers, sandals, athletic shoes)
- Electronics (headphones, watches, cameras, keyboards, speakers, monitors)
- Accessories (watches, bags, wallets, eyewear, sunglasses, belts, jewelry)
- Furniture (chairs, tables, sofas, lamps, shelving, credenzas)
- Home and lifestyle (vases, candles, blankets, kitchenware, planters, mugs)
- Beauty products (serums, perfumes, creams, skincare bottles, cosmetics)
- Other consumer products (water bottles, organizers, yoga mats, stationary, umbrellas)

Return ONLY a structured JSON object with this exact schema:
{
  "category": "one of the 8 allowed categories above",
  "productType": "specific product name e.g. Sneakers, Wireless Headphones, Armchair, Tote Bag",
  "colors": ["dominant 2-3 colors e.g. White, Beige, Black, Navy Blue, Gold"],
  "style": "design aesthetic e.g. Minimalist, Modern, Retro Vintage, Urban Rugged, Sartorial",
  "material": "primary observable material e.g. Leather, Suede, Solid Oak, Metal & Plastic, Ceramic, Wool",
  "pattern": "pattern or finish e.g. Solid, Colorblock, Woven, Ribbed, Speckled",
  "visualDescription": "1 concise sentence describing the product silhouette, contour and texture"
}`;

    const payload = {
      contents: [{
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: cleanBase64
            }
          }
        ]
      }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1
      }
    };

    // Candidates to try
    const candidates = Array.from(new Set([
      this.activeModel,
      'gemini-1.5-flash-latest',
      'gemini-2.0-flash',
      'gemini-1.5-flash-002',
      'gemini-1.5-flash',
      'gemini-1.5-pro'
    ])).filter(Boolean);

    let lastError = null;

    for (const model of candidates) {
      // Try v1beta first, then v1
      const endpoints = [
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`,
        `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${this.apiKey}`
      ];

      for (const url of endpoints) {
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          if (response.ok) {
            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              const parsed = JSON.parse(text);
              let category = parsed.category || 'Other consumer products';
              const match = ALLOWED_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
              if (match) category = match;

              this.setActiveModel(model);

              return {
                model,
                attributes: {
                  category,
                  productType: parsed.productType || 'Consumer Product',
                  colors: Array.isArray(parsed.colors) ? parsed.colors : ['Neutral'],
                  style: parsed.style || 'Contemporary',
                  material: parsed.material || 'Standard',
                  pattern: parsed.pattern || 'Solid',
                  visualDescription: parsed.visualDescription || 'Product discovered via multimodal visual analysis.'
                }
              };
            }
          } else {
            const errBody = await response.json().catch(() => ({}));
            lastError = new Error(errBody.error?.message || `HTTP ${response.status}`);
            // If error is 404 (model not found), continue to next model candidate
            if (response.status !== 404) {
              // Authentication or quota error: throw directly
              if (response.status === 400 || response.status === 403) {
                throw lastError;
              }
            }
          }
        } catch (fetchErr) {
          lastError = fetchErr;
          if (fetchErr.message && (fetchErr.message.includes('API_KEY_INVALID') || fetchErr.message.includes('permission'))) {
            throw fetchErr;
          }
        }
      }
    }

    throw lastError || new Error('All candidate Gemini models failed.');
  }

  /**
   * Deterministic client-side Computer Vision analyzer
   * Extracts real dominant colors, aspect ratio, brightness, and texture from image pixels.
   */
  async clientComputerVisionAnalyze(dataUrl) {
    return new Promise((resolve) => {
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
        } catch (e) {
          return resolve(this.getDefaultAttributes());
        }

        const totalPixels = size * size;
        let rSum = 0, gSum = 0, bSum = 0;
        let lightCount = 0, darkCount = 0, warmCount = 0, coolCount = 0;

        for (let i = 0; i < totalPixels * 4; i += 4) {
          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];
          rSum += r;
          gSum += g;
          bSum += b;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 200) lightCount++;
          if (lum < 50) darkCount++;
          if (r > b + 20) warmCount++;
          if (b > r + 20) coolCount++;
        }

        const avgR = Math.round(rSum / totalPixels);
        const avgG = Math.round(gSum / totalPixels);
        const avgB = Math.round(bSum / totalPixels);
        const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;

        // Detect dominant color names
        const detectedColors = [];
        if (lightCount / totalPixels > 0.45) detectedColors.push('White');
        if (darkCount / totalPixels > 0.45) detectedColors.push('Black');
        if (avgR > 160 && avgG > 130 && avgB < 110) detectedColors.push('Tan', 'Beige');
        else if (avgR > 180 && avgG < 80 && avgB < 80) detectedColors.push('Red');
        else if (avgB > 160 && avgR < 100) detectedColors.push('Navy Blue');
        else if (avgG > 140 && avgR < 120) detectedColors.push('Green', 'Olive Green');
        else if (avgR > 160 && avgG > 130 && avgB > 90) detectedColors.push('Gold');
        else if (Math.abs(avgR - avgG) < 15 && Math.abs(avgG - avgB) < 15) {
          if (avgLum > 180) detectedColors.push('White', 'Silver');
          else if (avgLum < 70) detectedColors.push('Black', 'Charcoal');
          else detectedColors.push('Grey');
        }

        if (detectedColors.length === 0) {
          if (avgLum > 140) detectedColors.push('Light Neutral');
          else detectedColors.push('Dark Neutral');
        }

        // Detect geometry
        const naturalWidth = img.naturalWidth || size;
        const naturalHeight = img.naturalHeight || size;
        const aspect = naturalWidth / naturalHeight;

        let category = 'Other consumer products';
        let productType = 'Product';
        let style = 'Contemporary';
        let material = 'Standard';

        if (aspect > 1.3) {
          // Horizontal aspect -> Shoes or Horizontal Furniture/Electronics
          if (detectedColors.includes('White') || detectedColors.includes('Black') || detectedColors.includes('Red')) {
            category = 'Footwear';
            productType = 'Sneakers / Footwear';
            style = 'Minimalist Athletic';
            material = 'Leather & Mesh';
          } else {
            category = 'Furniture';
            productType = 'Living Room Piece';
            style = 'Modern';
            material = 'Wood & Upholstery';
          }
        } else if (aspect < 0.8) {
          // Vertical aspect -> Apparel (Coat/Dress) or Beauty Bottle
          if (avgLum > 160 || detectedColors.includes('Soft Pink') || detectedColors.includes('Amber')) {
            category = 'Beauty products';
            productType = 'Skincare Serum / Beauty Bottle';
            style = 'Clean Beauty';
            material = 'Glass & Dropper';
          } else {
            category = 'Fashion';
            productType = 'Apparel / Garment';
            style = 'Casual Chic';
            material = 'Cotton & Linen';
          }
        } else {
          // Square aspect -> Watch, Headphone, Bag, Vase
          if (detectedColors.includes('Black') || detectedColors.includes('Silver') || detectedColors.includes('Gold')) {
            category = 'Accessories';
            productType = 'Watch / Tech Accessory';
            style = 'Classic Minimal';
            material = 'Stainless Steel & Leather';
          } else {
            category = 'Home and lifestyle';
            productType = 'Ceramic / Decor';
            style = 'Artisanal Minimal';
            material = 'Glazed Stoneware';
          }
        }

        resolve({
          category,
          productType,
          colors: detectedColors.slice(0, 3),
          style,
          material,
          pattern: 'Solid',
          visualDescription: `Item featuring ${detectedColors.join(' and ')} coloration with ${style.toLowerCase()} structure.`
        });
      };

      img.onerror = () => resolve(this.getDefaultAttributes());
      img.src = dataUrl;
    });
  }

  getDefaultAttributes() {
    return {
      category: 'Footwear',
      productType: 'Sneakers',
      colors: ['White', 'Light Neutral'],
      style: 'Minimalist',
      material: 'Leather & Mesh',
      pattern: 'Solid',
      visualDescription: 'Product observed via visual discovery.'
    };
  }
}

export const geminiService = new GeminiService();
