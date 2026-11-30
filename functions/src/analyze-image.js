/**
 * SnapFind — Backend Gemini Image Understanding Module
 * Calls Google Gemini multimodal model with strict structured JSON schema.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';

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

/**
 * Validates and normalizes parsed Gemini response
 * @param {Object} raw
 * @returns {Object}
 */
export function validateStructuredAttributes(raw) {
  const safe = (raw && typeof raw === 'object') ? raw : {};

  // Ensure category is clean
  let category = typeof safe.category === 'string' ? safe.category.trim() : 'Other consumer products';
  // Match to closest known category if fuzzy
  const matchedCat = ALLOWED_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
  if (matchedCat) {
    category = matchedCat;
  }

  const productType = typeof safe.productType === 'string' && safe.productType.trim().length > 0
    ? safe.productType.trim()
    : 'Consumer Product';

  const colors = Array.isArray(safe.colors)
    ? safe.colors.filter(c => typeof c === 'string' && c.trim().length > 0).map(c => c.trim())
    : ['Neutral'];

  const style = typeof safe.style === 'string' && safe.style.trim().length > 0
    ? safe.style.trim()
    : 'Contemporary';

  const material = typeof safe.material === 'string' && safe.material.trim().length > 0
    ? safe.material.trim()
    : 'Standard';

  const pattern = typeof safe.pattern === 'string' && safe.pattern.trim().length > 0
    ? safe.pattern.trim()
    : 'Solid';

  const visualDescription = typeof safe.visualDescription === 'string' && safe.visualDescription.trim().length > 0
    ? safe.visualDescription.trim()
    : 'Product observed via visual discovery.';

  return {
    category,
    productType,
    colors,
    style,
    material,
    pattern,
    visualDescription
  };
}

const CANDIDATE_MODELS = [
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash-002',
  'gemini-1.5-pro'
];

/**
 * Analyzes an image with Gemini 1.5/2.0 Flash multimodal model
 * Supports automatic fallback across available candidate models.
 * @param {string} base64Data
 * @param {string} mimeType
 * @param {string} [apiKey]
 * @returns {Promise<Object>} Structured visual attributes
 */
export async function analyzeImageWithGemini(base64Data, mimeType = 'image/jpeg', apiKey = null) {
  const effectiveKey = apiKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

  if (!effectiveKey) {
    throw new Error('GEMINI_API_KEY is not configured on the backend.');
  }

  if (!base64Data) {
    throw new Error('Missing image data for Gemini analysis.');
  }

  // Strip data URL prefix if present
  const cleanBase64 = base64Data.replace(/^data:image\/[a-z]+;base64,/, '');

  const genAI = new GoogleGenerativeAI(effectiveKey);

  const prompt = `You are the core computer vision system for SnapFind, an AI-powered visual product search engine.
Analyze the provided product photograph and extract its visual characteristics.
Supported categories are strictly:
- Fashion
- Footwear
- Electronics
- Accessories
- Furniture
- Home and lifestyle
- Beauty products
- Other consumer products

You must return a JSON object with this exact structure:
{
  "category": "one of the supported categories above",
  "productType": "e.g., Sneakers, Over-ear Headphones, Linen Shirt, Chronograph Watch, Lounge Chair, etc.",
  "colors": ["list of dominant colors visible in the image"],
  "style": "e.g., Minimalist, Retro Vintage, Urban Rugged, Modern, Classic, Scandinavian",
  "material": "e.g., Leather, Brushed Suede, Solid Oak, Ceramic, Merino Wool, Aluminum",
  "pattern": "e.g., Solid, Colorblock, Ribbed, Woven, Speckled",
  "visualDescription": "concise description of key visual contours, silhouette, and textures"
}
Do not invent missing characteristics. If uncertain, provide the most plausible observable attribute.`;

  const imagePart = {
    inlineData: {
      data: cleanBase64,
      mimeType: mimeType
    }
  };

  let lastError = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      });

      const result = await model.generateContent([prompt, imagePart]);
      const responseText = result.response.text();

      if (!responseText) continue;

      const cleanText = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      let parsed;
      try {
        parsed = JSON.parse(cleanText);
      } catch (parseErr) {
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error(`Failed to parse Gemini response as JSON: ${cleanText}`);
        }
      }

      return validateStructuredAttributes(parsed);
    } catch (err) {
      lastError = err;
      // If error is invalid API key, rethrow immediately
      if (err.message && (err.message.includes('API_KEY_INVALID') || err.message.includes('permission'))) {
        throw err;
      }
      console.warn(`[Gemini Backend] Model ${modelName} analysis failed, trying next candidate:`, err.message);
    }
  }

  throw lastError || new Error('All candidate Gemini models failed to analyze image.');
}
