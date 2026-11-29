/**
 * SnapFind — Backend Conversational Refinement Module
 * Interprets natural language search adjustments via Google Gemini API,
 * validates schema, deterministically merges filters, and generates feedback.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';

export const ALLOWED_INTENTS = [
  'refine_search',
  'sort_results',
  'remove_filter',
  'reset_filters',
  'clarify'
];

export const ALLOWED_SORT_OPTIONS = [
  'best_match',
  'price_asc',
  'price_desc'
];

/**
 * Validates and normalizes structured JSON output from Gemini
 */
export function validateRefinementOutput(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      intent: 'clarify',
      requiresClarification: true,
      clarificationQuestion: "Could you specify what details you'd like to adjust?",
      assistantMessage: "Could you specify what details you'd like to adjust?"
    };
  }

  const intent = ALLOWED_INTENTS.includes(raw.intent) ? raw.intent : 'refine_search';
  const requiresClarification = Boolean(raw.requiresClarification);
  const clarificationQuestion = typeof raw.clarificationQuestion === 'string' ? raw.clarificationQuestion : null;
  const assistantMessage = typeof raw.assistantMessage === 'string' ? raw.assistantMessage : null;

  const addedFilters = {};
  const modifiedFilters = {};
  const removedFilters = Array.isArray(raw.removedFilters)
    ? raw.removedFilters.filter(k => typeof k === 'string').map(k => k.trim())
    : [];

  const sanitizeObj = (src, target) => {
    if (!src || typeof src !== 'object') return;
    if (typeof src.category === 'string' && src.category.trim()) target.category = src.category.trim();
    if (Array.isArray(src.colors) && src.colors.length > 0) {
      target.colors = src.colors.filter(c => typeof c === 'string' && c.trim()).map(c => c.trim());
    } else if (typeof src.color === 'string' && src.color.trim()) {
      target.colors = [src.color.trim()];
    }
    if (typeof src.material === 'string' && src.material.trim()) target.material = src.material.trim();
    if (typeof src.style === 'string' && src.style.trim()) target.style = src.style.trim();
    if (typeof src.pattern === 'string' && src.pattern.trim()) target.pattern = src.pattern.trim();
    if (src.minPrice !== undefined && src.minPrice !== null && !isNaN(Number(src.minPrice))) {
      target.minPrice = Math.max(0, Number(src.minPrice));
    }
    if (src.maxPrice !== undefined && src.maxPrice !== null && !isNaN(Number(src.maxPrice))) {
      target.maxPrice = Math.max(0, Number(src.maxPrice));
    }
  };

  sanitizeObj(raw.addedFilters, addedFilters);
  sanitizeObj(raw.modifiedFilters, modifiedFilters);

  let sortBy = null;
  if (raw.sortBy && ALLOWED_SORT_OPTIONS.includes(raw.sortBy)) {
    sortBy = raw.sortBy;
  }

  return {
    intent,
    addedFilters,
    modifiedFilters,
    removedFilters,
    sortBy,
    preserveExistingFilters: raw.preserveExistingFilters !== false,
    requiresClarification,
    clarificationQuestion,
    assistantMessage
  };
}

/**
 * Deterministically merges newly requested filters with existing active filters
 */
export function mergeFilters(currentFilters = {}, validatedRefinement = {}) {
  const {
    intent,
    addedFilters = {},
    modifiedFilters = {},
    removedFilters = [],
    preserveExistingFilters = true
  } = validatedRefinement;

  if (intent === 'reset_filters') {
    return {
      category: currentFilters.category || null,
      colors: [],
      materials: [],
      minPrice: null,
      maxPrice: null
    };
  }

  const base = preserveExistingFilters
    ? JSON.parse(JSON.stringify(currentFilters || {}))
    : { category: currentFilters.category || null, colors: [], materials: [], minPrice: null, maxPrice: null };

  if (!base.colors) base.colors = [];
  if (!base.materials) base.materials = [];

  // Remove explicit filter keys
  if (Array.isArray(removedFilters)) {
    for (const key of removedFilters) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'color' || lowerKey === 'colors') {
        base.colors = [];
      } else if (lowerKey === 'material' || lowerKey === 'materials') {
        base.materials = [];
        delete base.material;
      } else if (lowerKey === 'price' || lowerKey === 'budget' || lowerKey === 'maxprice') {
        base.maxPrice = null;
        base.minPrice = null;
      } else if (lowerKey === 'style') {
        delete base.style;
      } else if (lowerKey === 'pattern') {
        delete base.pattern;
      }
    }
  }

  // Apply added/modified filters
  const incoming = { ...addedFilters, ...modifiedFilters };

  if (incoming.category) base.category = incoming.category;
  if (incoming.colors && incoming.colors.length > 0) base.colors = [...incoming.colors];
  if (incoming.material) {
    base.material = incoming.material;
    base.materials = [incoming.material];
  }
  if (incoming.style) base.style = incoming.style;
  if (incoming.pattern) base.pattern = incoming.pattern;
  if (incoming.minPrice !== undefined) base.minPrice = incoming.minPrice;
  if (incoming.maxPrice !== undefined) base.maxPrice = incoming.maxPrice;

  return base;
}

/**
 * Deterministic natural language fallback parser for offline execution
 */
export function fallbackNaturalLanguageParser(instruction, context = {}) {
  const lower = instruction.toLowerCase().trim();
  const addedFilters = {};
  const removedFilters = [];
  let sortBy = null;
  let intent = 'refine_search';

  // Budget / Max Price
  const priceMatches = [
    /(?:under|below|less than|max(?:imum)?|budget of?)\s*(?:ngn|n|₦)?\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)\s*(k|thousand)?/i,
    /(?:ngn|n|₦)\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)\s*(k|thousand)?(?:\s*(?:or less|max|budget))/i,
    /([0-9]+)\s*k\b/i
  ];

  for (const regex of priceMatches) {
    const match = lower.match(regex);
    if (match) {
      let numStr = match[1].replace(/,/g, '');
      let val = parseFloat(numStr);
      if (match[2] && (match[2].toLowerCase() === 'k' || match[2].toLowerCase() === 'thousand')) {
        val *= 1000;
      } else if (regex === priceMatches[2]) {
        val *= 1000;
      }
      if (!isNaN(val) && val > 0) {
        addedFilters.maxPrice = val;
        break;
      }
    }
  }

  // Sort orders
  if (/(?:cheap|cheaper|lowest price|most affordable|least expensive)/i.test(lower)) {
    sortBy = 'price_asc';
    intent = 'sort_results';
  } else if (/(?:expensive|premium|highest price|luxury|top priced)/i.test(lower)) {
    sortBy = 'price_desc';
    intent = 'sort_results';
  } else if (/(?:best match|relevance|most similar|original order)/i.test(lower)) {
    sortBy = 'best_match';
    intent = 'sort_results';
  }

  // Category / Product Group corrections
  if (/(?:shoe|shoes|sneaker|sneakers|footwear|boots|runners|loafers)/i.test(lower)) {
    addedFilters.category = 'Footwear';
    addedFilters.productTypeGroup = 'footwear';
  } else if (/(?:headphone|headphones|earbud|earbuds|audio|speaker|electronics)/i.test(lower)) {
    addedFilters.category = 'Electronics';
    addedFilters.productTypeGroup = 'audio';
  } else if (/(?:watch|watches|chronograph|timepiece)/i.test(lower)) {
    addedFilters.category = 'Accessories';
    addedFilters.productTypeGroup = 'watch';
  } else if (/(?:bag|bags|tote|backpack|handbag)/i.test(lower)) {
    addedFilters.category = 'Accessories';
    addedFilters.productTypeGroup = 'bag';
  } else if (/(?:sunglasses|shades|eyewear)/i.test(lower)) {
    addedFilters.category = 'Accessories';
    addedFilters.productTypeGroup = 'eyewear';
  } else if (/(?:chair|chairs|armchair|sofa|table|furniture|lounge)/i.test(lower)) {
    addedFilters.category = 'Furniture';
    addedFilters.productTypeGroup = 'furniture_seating';
  } else if (/(?:serum|perfume|fragrance|skincare|beauty|lotion|cream)/i.test(lower)) {
    addedFilters.category = 'Beauty products';
    addedFilters.productTypeGroup = 'beauty';
  } else if (/(?:shirt|shirts|tee|t-shirt|polo|overshirt|top|tops)/i.test(lower)) {
    addedFilters.category = 'Fashion';
    addedFilters.productTypeGroup = 'shirt';
  }

  // Colors
  const KNOWN_COLORS = [
    'black', 'white', 'brown', 'tan', 'beige', 'blue', 'navy',
    'red', 'burgundy', 'green', 'olive', 'grey', 'gray', 'charcoal',
    'yellow', 'gold', 'silver', 'pink', 'orange'
  ];
  for (const c of KNOWN_COLORS) {
    const re = new RegExp(`\\b${c}\\b`, 'i');
    if (re.test(lower)) {
      if (!addedFilters.colors) addedFilters.colors = [];
      const titleCase = c.charAt(0).toUpperCase() + c.slice(1);
      if (!addedFilters.colors.includes(titleCase)) {
        addedFilters.colors.push(titleCase);
      }
    }
  }

  // Materials
  const KNOWN_MATERIALS = ['leather', 'suede', 'cotton', 'wool', 'linen', 'silk', 'wood', 'oak', 'ceramic', 'metal', 'mesh'];
  for (const m of KNOWN_MATERIALS) {
    const re = new RegExp(`\\b${m}\\b`, 'i');
    if (re.test(lower)) {
      addedFilters.material = m.charAt(0).toUpperCase() + m.slice(1);
    }
  }

  // Filter removal
  if (/(?:any colour|any color|all colours|all colors|remove colou?r)/i.test(lower)) {
    removedFilters.push('colors');
    intent = 'remove_filter';
  }
  if (/(?:any material|remove material|any fabric)/i.test(lower)) {
    removedFilters.push('materials');
    intent = 'remove_filter';
  }
  if (/(?:remove budget|any price|no price limit|clear price)/i.test(lower)) {
    removedFilters.push('price');
    intent = 'remove_filter';
  }
  if (/(?:reset|start over|clear all|show all)/i.test(lower)) {
    intent = 'reset_filters';
  }

  return {
    intent,
    addedFilters,
    modifiedFilters: {},
    removedFilters,
    sortBy,
    preserveExistingFilters: intent !== 'reset_filters',
    requiresClarification: false
  };
}

/**
 * Interprets user instruction using Gemini 1.5/2.0 Flash
 */
export async function interpretWithGemini(instruction, searchContext = {}, apiKey = process.env.GEMINI_API_KEY) {
  if (!apiKey) {
    return fallbackNaturalLanguageParser(instruction, searchContext);
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1
    }
  });

  const prompt = `You are SnapFind's conversational refinement AI for an ecommerce visual shopping assistant.
A user has performed a visual product search and is now issuing a natural language follow-up instruction to adjust their results.

Current search context:
- Category: ${searchContext.category || 'Unknown'}
- Original Attributes: ${JSON.stringify(searchContext.detectedAttributes || {})}
- Active Filters: ${JSON.stringify(searchContext.currentFilters || {})}
- Current Sort: ${searchContext.currentSort || 'best_match'}

User Instruction: "${instruction}"

Analyze the instruction and return a valid JSON object matching this schema:
{
  "intent": "refine_search" | "sort_results" | "remove_filter" | "reset_filters" | "clarify",
  "addedFilters": {
    "category": string or omit,
    "colors": [string] or omit,
    "material": string or omit,
    "style": string or omit,
    "pattern": string or omit,
    "minPrice": number or omit,
    "maxPrice": number or omit
  },
  "modifiedFilters": {},
  "removedFilters": [string],
  "sortBy": "best_match" | "price_asc" | "price_desc" | null,
  "preserveExistingFilters": boolean (true by default unless user asked to reset/clear),
  "requiresClarification": boolean,
  "clarificationQuestion": string or null,
  "assistantMessage": "A concise, professional one-sentence confirmation to the user acknowledging the exact change (e.g., 'Got it. I\\'ve updated your search to show black options under ₦20,000.')."
}

Ensure prices are converted to raw numbers in Nigerian Naira (NGN). E.g., 'under 20k' or '20,000' -> maxPrice: 20000.`;

  try {
    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());
    return validateRefinementOutput(parsed);
  } catch (err) {
    console.warn('Gemini interpretation failed, falling back:', err.message);
    return fallbackNaturalLanguageParser(instruction, searchContext);
  }
}

/**
 * Generates natural assistant response text
 */
export function generateFeedbackMessage(refinement, updatedFilters, updatedSort) {
  if (refinement.assistantMessage) return refinement.assistantMessage;

  const parts = [];
  if (refinement.intent === 'reset_filters') {
    return "All refinement filters have been reset to match your original photo search.";
  }

  if (updatedFilters.colors && updatedFilters.colors.length > 0) {
    parts.push(`${updatedFilters.colors.join(' and ')} options`);
  }
  if (updatedFilters.material) {
    parts.push(`crafted in ${updatedFilters.material}`);
  }
  if (updatedFilters.maxPrice) {
    parts.push(`under ₦${Number(updatedFilters.maxPrice).toLocaleString()}`);
  }

  if (updatedSort === 'price_asc') {
    return parts.length > 0
      ? `Updated to show ${parts.join(', ')}, sorted by price from low to high.`
      : "Here are the most affordable matches sorted by price.";
  }

  if (updatedSort === 'price_desc') {
    return parts.length > 0
      ? `Updated to show ${parts.join(', ')}, sorted by highest price first.`
      : "Here are the highest priced matches first.";
  }

  if (parts.length > 0) {
    return `Got it! I've updated your search to show ${parts.join(', ')}.`;
  }

  return "I have refreshed your results according to your instructions.";
}
