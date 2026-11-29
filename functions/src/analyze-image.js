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
  if (!raw || typeof raw !== 'object') {
    throw new Error('Gemini response is not a valid JSON object.');
  }

  // Ensure category is clean
  let category = typeof raw.category === 'string' ? raw.category.trim() : 'Other consumer products';
  // Match to closest known category if fuzzy
  const matchedCat = ALLOWED_CATEGORIES.find(c => c.toLowerCase() === category.toLowerCase());
  if (matchedCat) {
    category = matchedCat;
  }

  const productType = typeof raw.productType === 'string' ? raw.productType.trim() : 'Consumer Product';
  const colors = Array.isArray(raw.colors)
    ? raw.colors.filter(c => typeof c === 'string' && c.trim().length > 0).map(c => c.trim())
    : [];

  const style = typeof raw.style === 'string' ? raw.style.trim() : 'Contemporary';
  const material = typeof raw.material === 'string' ? raw.material.trim() : 'Unspecified';
  const pattern = typeof raw.pattern === 'string' ? raw.pattern.trim() : 'Solid';
  const visualDescription = typeof raw.visualDescription === 'string'
    ? raw.visualDescription.trim()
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

/**
 * Analyzes an image with Gemini 1.5/2.0 Flash multimodal model
 * @param {string} base64Data
 * @param {string} mimeType
 * @param {string} [apiKey]
 * @returns {Promise<Object>} Structured visual attributes
 */
export async function analyzeImageWithGemini(base64Data, mimeType = 'image/jpeg', apiKey = process.env.GEMINI_API_KEY) {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the backend.');
  }

  if (!base64Data) {
    throw new Error('Missing image data for Gemini analysis.');
  }

  // Strip data URL prefix if present
  const cleanBase64 = base64Data.replace(/^data:image\/[a-z]+;base64,/, '');

  const genAI = new GoogleGenerativeAI(apiKey);
  // Use gemini-1.5-flash or gemini-2.0-flash with structured JSON response
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2
    }
  });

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

  const result = await model.generateContent([prompt, imagePart]);
  const responseText = result.response.text();

  let parsed;
  try {
    parsed = JSON.parse(responseText);
  } catch (err) {
    throw new Error(`Failed to parse Gemini response as JSON: ${responseText}`);
  }

  return validateStructuredAttributes(parsed);
}
