/**
 * SnapFind — Conversational Refinement & Natural Language Search Engine
 * Interprets user instructions using Google Gemini structured output, validates contracts,
 * and performs deterministic state-preserving filter merging.
 */
import { geminiService } from './gemini-service.js';
import { memoryService } from './memory-service.js';
import { formatNaira } from '../utils/formatters.js';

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

class RefinementService {
  /**
   * Parses and applies a natural language refinement instruction to an active search
   * @param {Object} options
   * @param {string} options.searchId
   * @param {string} options.userInstruction
   * @returns {Promise<{
   *   success: boolean,
   *   refinement: Object,
   *   updatedFilters: Object,
   *   updatedSort: string,
   *   assistantMessage: string,
   *   requiresClarification: boolean
   * }>}
   */
  async processRefinement({ searchId, userInstruction }) {
    if (!userInstruction || typeof userInstruction !== 'string') {
      throw new Error('Refinement instruction must be a non-empty string.');
    }

    const cleanInput = userInstruction.trim();
    const searchDoc = memoryService.getSearchState(searchId);

    if (!searchDoc) {
      throw new Error(`Search session "${searchId}" not found. Please initiate a visual search first.`);
    }

    // Record user message in memory
    memoryService.addMessage(searchId, {
      role: 'user',
      content: cleanInput
    });

    // 1. Interpret instruction via Gemini Structured API or Deterministic NL Engine
    let interpretation = null;
    try {
      interpretation = await this.interpretWithGemini(cleanInput, searchDoc);
    } catch (err) {
      console.warn('[RefinementService] Gemini interpretation fallback:', err);
      interpretation = this.fallbackNaturalLanguageParser(cleanInput, searchDoc);
    }

    // 2. Validate and sanitize interpretation output
    const validated = this.validateRefinementOutput(interpretation);

    // 3. Handle clarification request
    if (validated.requiresClarification) {
      const clarifyMsg = validated.clarificationQuestion || "Could you specify what details you'd like to adjust?";
      memoryService.addMessage(searchId, {
        role: 'assistant',
        content: clarifyMsg,
        refinementJSON: validated
      });

      return {
        success: true,
        refinement: validated,
        updatedFilters: searchDoc.currentFilters,
        updatedSort: searchDoc.currentSort,
        assistantMessage: clarifyMsg,
        requiresClarification: true
      };
    }

    // 4. Deterministic Filter Merging
    const previousFilters = { ...searchDoc.currentFilters };
    const previousSort = searchDoc.currentSort;

    const updatedFilters = this.mergeFilters(previousFilters, validated);
    const updatedSort = validated.sortBy && ALLOWED_SORT_OPTIONS.includes(validated.sortBy)
      ? validated.sortBy
      : previousSort;

    // 5. Generate conversational feedback message
    const assistantMessage = validated.assistantMessage || this.generateFeedbackMessage(validated, updatedFilters, updatedSort);

    // 6. Persist updated search state and assistant message
    memoryService.saveSearchState(searchId, {
      currentFilters: updatedFilters,
      currentSort: updatedSort
    });

    memoryService.addMessage(searchId, {
      role: 'assistant',
      content: assistantMessage,
      refinementJSON: validated
    });

    memoryService.recordHistory(searchId, {
      instruction: cleanInput,
      previousFilters,
      updatedFilters,
      previousSort,
      updatedSort
    });

    return {
      success: true,
      refinement: validated,
      updatedFilters,
      updatedSort,
      assistantMessage,
      requiresClarification: false
    };
  }

  /**
   * Invokes Gemini to interpret user instruction with strict JSON schema
   */
  async interpretWithGemini(userInstruction, searchDoc) {
    // Check if live API key is available
    if (!geminiService.hasApiKey()) {
      return this.fallbackNaturalLanguageParser(userInstruction, searchDoc);
    }

    const currentFilters = searchDoc.currentFilters || {};
    const detected = searchDoc.detectedAttributes || {};
    const recentMessages = (searchDoc.messages || []).slice(-4).map(m => `${m.role}: ${m.content}`).join('\n');

    const prompt = `You are the Natural Language Search Interpreter for SnapFind, an AI visual shopping engine.
Convert the shopper's natural language request into a strictly structured JSON search refinement contract.

Current Product Attributes:
- Detected Category: "${detected.category || 'Unknown'}"
- Product Type: "${detected.productType || 'Unknown'}"
- Visual Silhouette: "${detected.visualDescription || ''}"

Current Active Filters:
- Category: ${currentFilters.category || 'All'}
- Active Colors: ${JSON.stringify(currentFilters.colors || [])}
- Active Materials: ${JSON.stringify(currentFilters.materials || [])}
- Maximum Price: ${currentFilters.maxPrice ? `₦${currentFilters.maxPrice}` : 'None'}
- Current Sorting: "${searchDoc.currentSort || 'best_match'}"

Recent Conversation Context:
${recentMessages || 'None'}

User Instruction: "${userInstruction}"

RULES:
1. "addedFilters": specify only filters being newly added or changed.
2. "maxPrice": extract numbers cleanly (e.g., "under 20k", "20,000", "NGN 20k" -> 20000). Prices are in Nigerian Naira (₦).
3. "removedFilters": if the user says "any color", "remove color", "no price limit", list the keys to remove (e.g. ["colors"], ["maxPrice"]).
4. "sortBy": if the user asks for cheaper, more affordable, lowest price, set to "price_asc". If highest price, set to "price_desc". If best match, set to "best_match". Otherwise null.
5. "preserveExistingFilters": MUST be true unless the user asks to start over or reset all filters.
6. "assistantMessage": Write a concise, natural, polite 1-sentence response explaining what changed (e.g., "Got it! I've filtered your search for black options under ₦20,000.").

Return ONLY a JSON object matching this schema:
{
  "intent": "refine_search" | "sort_results" | "remove_filter" | "reset_filters" | "clarify",
  "addedFilters": {
    "colors": string[] (e.g. ["Black"]),
    "materials": string[] (e.g. ["Leather"]),
    "styles": string[],
    "maxPrice": number | null,
    "minScore": number | null
  },
  "modifiedFilters": {},
  "removedFilters": string[],
  "sortBy": "price_asc" | "price_desc" | "best_match" | null,
  "preserveExistingFilters": true,
  "requiresClarification": false,
  "clarificationQuestion": null,
  "assistantMessage": string
}`;

    const rawResponse = await geminiService.generateTextResponse(prompt);
    return JSON.parse(rawResponse);
  }

  /**
   * Deterministic Natural Language Parser fallback
   * Provides rock-solid parsing for common ecommerce expressions without network dependencies
   */
  fallbackNaturalLanguageParser(instruction, searchDoc) {
    const text = instruction.toLowerCase().trim();
    const addedFilters = {};
    const removedFilters = [];
    let sortBy = null;
    let intent = 'refine_search';
    let assistantMsg = '';

    // 1. Reset / Clear Intent
    if (text === 'reset' || text.includes('reset filter') || text.includes('clear filter') || text.includes('start over')) {
      return {
        intent: 'reset_filters',
        addedFilters: {},
        modifiedFilters: {},
        removedFilters: ['colors', 'maxPrice', 'materials', 'styles'],
        sortBy: 'best_match',
        preserveExistingFilters: false,
        requiresClarification: false,
        clarificationQuestion: null,
        assistantMessage: 'Reset all custom filters back to initial visual discoveries.'
      };
    }

    // 2. Price / Budget extraction (e.g. "under 20k", "under NGN 20,000", "below 30k", "max 40000")
    const priceMatch = text.match(/(?:under|below|less than|max|budget(?: of)?|within)\s*(?:ngn|₦)?\s*(\d+(?:[.,]\d+)?)\s*(k|thousand)?/i);
    if (priceMatch) {
      let rawVal = parseFloat(priceMatch[1].replace(/,/g, ''));
      if (priceMatch[2]?.toLowerCase() === 'k' || text.includes(`${priceMatch[1]}k`)) {
        rawVal = rawVal * 1000;
      } else if (rawVal < 200) {
        // e.g. "under 25" usually means 25k in fashion ecommerce
        rawVal = rawVal * 1000;
      }
      addedFilters.maxPrice = Math.round(rawVal);
    }

    // Remove price limit
    if (text.includes('any price') || text.includes('no price limit') || text.includes('remove budget')) {
      removedFilters.push('maxPrice');
    }

    // 3. Sorting extraction
    if (text.includes('cheaper') || text.includes('cheapest') || text.includes('lowest price') || text.includes('low to high') || text.includes('affordable')) {
      sortBy = 'price_asc';
      intent = 'sort_results';
    } else if (text.includes('most expensive') || text.includes('highest price') || text.includes('high to low') || text.includes('premium')) {
      sortBy = 'price_desc';
      intent = 'sort_results';
    } else if (text.includes('best match') || text.includes('most relevant') || text.includes('default sort')) {
      sortBy = 'best_match';
    }

    // Category / Product Group corrections
    if (/(?:shoe|shoes|sneaker|sneakers|footwear|boots|runners|loafers)/i.test(text)) {
      addedFilters.category = 'Footwear';
      addedFilters.productTypeGroup = 'footwear';
    } else if (/(?:headphone|headphones|earbud|earbuds|audio|speaker|electronics)/i.test(text)) {
      addedFilters.category = 'Electronics';
      addedFilters.productTypeGroup = 'audio';
    } else if (/(?:watch|watches|chronograph|timepiece)/i.test(text)) {
      addedFilters.category = 'Accessories';
      addedFilters.productTypeGroup = 'watch';
    } else if (/(?:bag|bags|tote|backpack|handbag)/i.test(text)) {
      addedFilters.category = 'Accessories';
      addedFilters.productTypeGroup = 'bag';
    } else if (/(?:sunglasses|shades|eyewear)/i.test(text)) {
      addedFilters.category = 'Accessories';
      addedFilters.productTypeGroup = 'eyewear';
    } else if (/(?:chair|chairs|armchair|sofa|table|furniture|lounge)/i.test(text)) {
      addedFilters.category = 'Furniture';
      addedFilters.productTypeGroup = 'furniture_seating';
    } else if (/(?:serum|perfume|fragrance|skincare|beauty|lotion|cream)/i.test(text)) {
      addedFilters.category = 'Beauty products';
      addedFilters.productTypeGroup = 'beauty';
    } else if (/(?:shirt|shirts|tee|t-shirt|polo|overshirt|top|tops)/i.test(text)) {
      addedFilters.category = 'Fashion';
      addedFilters.productTypeGroup = 'shirt';
    }

    // 4. Color extraction
    const commonColors = [
      'white', 'black', 'beige', 'grey', 'gray', 'charcoal', 'red', 'brown',
      'tan', 'gold', 'silver', 'navy blue', 'navy', 'blue', 'sky blue',
      'green', 'olive green', 'olive', 'cream', 'off-white', 'sage green'
    ];

    if (text.includes('any color') || text.includes('any colour') || text.includes('remove color') || text.includes('no color filter')) {
      removedFilters.push('colors');
      intent = 'remove_filter';
    } else {
      const foundColors = [];
      for (const color of commonColors) {
        const regex = new RegExp(`(^|[^a-z])${color}([^a-z]|$)`, 'i');
        if (regex.test(text)) {
          const capitalized = color.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          foundColors.push(capitalized);
        }
      }
      if (foundColors.length > 0) {
        addedFilters.colors = foundColors;
      }
    }

    // 5. Material extraction
    const commonMaterials = ['leather', 'suede', 'cotton', 'linen', 'wool', 'corduroy', 'silk', 'chambray', 'denim', 'wood', 'metal'];
    if (text.includes('any material') || text.includes('remove material')) {
      removedFilters.push('materials');
    } else {
      const foundMaterials = [];
      for (const mat of commonMaterials) {
        if (text.includes(mat)) {
          foundMaterials.push(mat.charAt(0).toUpperCase() + mat.slice(1));
        }
      }
      if (foundMaterials.length > 0) {
        addedFilters.materials = foundMaterials;
      }
    }

    return {
      intent,
      addedFilters,
      modifiedFilters: {},
      removedFilters,
      sortBy,
      preserveExistingFilters: true,
      requiresClarification: false,
      clarificationQuestion: null,
      assistantMessage: assistantMsg
    };
  }

  /**
   * Validates and normalizes structured refinement contract
   */
  validateRefinementOutput(raw) {
    if (!raw || typeof raw !== 'object') {
      return {
        intent: 'refine_search',
        addedFilters: {},
        modifiedFilters: {},
        removedFilters: [],
        sortBy: null,
        preserveExistingFilters: true,
        requiresClarification: false,
        clarificationQuestion: null
      };
    }

    const intent = ALLOWED_INTENTS.includes(raw.intent) ? raw.intent : 'refine_search';
    const added = raw.addedFilters && typeof raw.addedFilters === 'object' ? raw.addedFilters : {};
    const removed = Array.isArray(raw.removedFilters) ? raw.removedFilters : [];
    const sortBy = ALLOWED_SORT_OPTIONS.includes(raw.sortBy) ? raw.sortBy : null;
    const preserve = raw.preserveExistingFilters !== false;

    // Sanitize added filters
    const cleanAdded = {};

    if (Array.isArray(added.colors)) {
      cleanAdded.colors = added.colors
        .filter(c => typeof c === 'string' && c.trim().length > 0)
        .map(c => c.trim());
    }

    if (Array.isArray(added.materials)) {
      cleanAdded.materials = added.materials
        .filter(m => typeof m === 'string' && m.trim().length > 0)
        .map(m => m.trim());
    }

    if (added.maxPrice !== undefined && added.maxPrice !== null) {
      const num = Number(added.maxPrice);
      if (!isNaN(num) && num > 0) {
        cleanAdded.maxPrice = Math.round(num);
      }
    }

    return {
      intent,
      addedFilters: cleanAdded,
      modifiedFilters: raw.modifiedFilters || {},
      removedFilters: removed,
      sortBy,
      preserveExistingFilters: preserve,
      requiresClarification: Boolean(raw.requiresClarification),
      clarificationQuestion: raw.clarificationQuestion || null,
      assistantMessage: raw.assistantMessage || ''
    };
  }

  /**
   * Deterministically merges refinement constraints into active filters
   * Strictly preserves unmentioned filters (e.g. Category, strict maxPrice)
   */
  mergeFilters(currentFilters = {}, refinement) {
    // If not preserving existing filters, reset to clean default
    const base = refinement.preserveExistingFilters
      ? { ...currentFilters }
      : {
          category: currentFilters.category || null,
          productTypeGroup: currentFilters.productTypeGroup || null,
          colors: [],
          materials: [],
          styles: [],
          minScore: 0,
          maxPrice: null
        };

    // 1. Process Removed Filters
    if (Array.isArray(refinement.removedFilters)) {
      for (const key of refinement.removedFilters) {
        if (key === 'colors') base.colors = [];
        else if (key === 'materials') base.materials = [];
        else if (key === 'styles') base.styles = [];
        else if (key === 'maxPrice') base.maxPrice = null;
        else if (key === 'minScore') base.minScore = 0;
      }
    }

    // 2. Process Added and Modified Filters
    const updates = { ...(refinement.addedFilters || {}), ...(refinement.modifiedFilters || {}) };

    if (Array.isArray(updates.colors)) {
      base.colors = [...updates.colors];
    }

    if (Array.isArray(updates.materials)) {
      base.materials = [...updates.materials];
    }

    if (updates.maxPrice !== undefined) {
      base.maxPrice = updates.maxPrice;
    }

    if (updates.minScore !== undefined && updates.minScore !== null) {
      base.minScore = Number(updates.minScore) || 0;
    }

    if (updates.category) {
      base.category = updates.category;
    }

    return base;
  }

  /**
   * Generates a clear, natural English conversational feedback string
   */
  generateFeedbackMessage(refinement, updatedFilters, updatedSort) {
    const parts = [];

    if (refinement.addedFilters?.colors?.length) {
      parts.push(`showing ${refinement.addedFilters.colors.join(' & ')} products`);
    } else if (refinement.removedFilters?.includes('colors')) {
      parts.push('cleared the color filter to show all palettes');
    }

    if (refinement.addedFilters?.materials?.length) {
      parts.push(`focusing on ${refinement.addedFilters.materials.join(', ')}`);
    }

    if (refinement.addedFilters?.maxPrice) {
      parts.push(`budget set to a maximum of ${formatNaira(refinement.addedFilters.maxPrice)}`);
    } else if (refinement.removedFilters?.includes('maxPrice')) {
      parts.push('removed the price cap');
    }

    if (updatedSort === 'price_asc') {
      parts.push('sorted by lowest price first');
    } else if (updatedSort === 'price_desc') {
      parts.push('sorted by highest price first');
    }

    if (parts.length === 0) {
      return "Got it! I've updated your search results.";
    }

    const joined = parts.join(', and ');
    return `Got it! I've updated your search: ${joined.charAt(0).toLowerCase() + joined.slice(1)}.`;
  }
}

export const refinementService = new RefinementService();
