/**
 * SnapFind — Intelligent No-Result & Alternative Recommendation Service
 * Implements controlled relaxation strategy (category and budget preservation,
 * separate above-budget discovery, and actionable adjustment plans).
 */
import { hybridMatcher } from './search-service.js';
import { formatNaira } from '../utils/formatters.js';
import { detectProductGroup, PRODUCT_GROUPS } from '../utils/taxonomy.js';

class RecommendationService {
  /**
   * Analyzes an empty search result state and generates explanations,
   * relaxed alternatives, above-budget options, and actionable adjustment buttons.
   * 
   * @param {Object} options
   * @param {Array} options.catalog Real catalog products
   * @param {Object} options.filters Active search filters
   * @param {Object} options.detectedAttributes Original image analysis attributes
   * @param {number[]} options.queryEmbedding Standardized 16-D feature vector
   * @returns {Object} Comprehensive diagnostic & recommendation package
   */
  generateAlternatives({ catalog = [], filters = {}, detectedAttributes = null, queryEmbedding = null }) {
    const category = filters.category || detectedAttributes?.category || null;
    const detectedGroup = detectProductGroup(detectedAttributes?.productType, detectedAttributes?.category, detectedAttributes?.visualDescription);
    const colors = Array.isArray(filters.colors) ? filters.colors : [];
    const materials = Array.isArray(filters.materials) ? filters.materials : [];
    const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
    const minScore = filters.minScore || 0;

    // 1. Diagnose restrictive constraints
    const sameCategoryItems = catalog.filter(p => {
      if (detectedGroup && detectedGroup !== PRODUCT_GROUPS.OTHER) {
        return detectProductGroup(p.productType, p.category, p.name) === detectedGroup;
      }
      return category ? p.category.toLowerCase() === category.toLowerCase() : true;
    });

    const itemsUnderBudget = maxPrice
      ? sameCategoryItems.filter(p => p.price <= maxPrice)
      : sameCategoryItems;

    const itemsMatchingColor = colors.length
      ? sameCategoryItems.filter(p => Array.isArray(p.colors) && p.colors.some(c => colors.some(fc => fc.toLowerCase() === c.toLowerCase())))
      : sameCategoryItems;

    // Diagnose reason
    let diagnosticReason = '';
    const constraintDescriptions = [];
    if (colors.length) constraintDescriptions.push(`${colors.join('/')} palette`);
    if (materials.length) constraintDescriptions.push(materials.join(', '));
    if (maxPrice) constraintDescriptions.push(`under ${formatNaira(maxPrice)}`);

    const productLabel = detectedAttributes?.productType || category || 'products';

    if (maxPrice && itemsUnderBudget.length === 0 && sameCategoryItems.length > 0) {
      const minAvailable = Math.min(...sameCategoryItems.map(p => p.price));
      diagnosticReason = `We couldn't find ${constraintDescriptions.join(' ')} ${productLabel} under your budget of ${formatNaira(maxPrice)}. In our catalog, similar items start at ${formatNaira(minAvailable)}.`;
    } else if (colors.length && itemsMatchingColor.length === 0) {
      diagnosticReason = `No ${productLabel} in ${colors.join(', ')} currently match all your active specifications.`;
    } else {
      diagnosticReason = `Your combination of filters (${constraintDescriptions.join(', ') || 'current criteria'}) is currently too narrow for our available catalog inventory.`;
    }

    // 2. Set A: Relaxed Alternatives Within Strict Budget
    // (Strictly preserves budget <= maxPrice and category, relaxes color/material)
    let relaxedWithinBudget = [];
    if (itemsUnderBudget.length > 0) {
      relaxedWithinBudget = hybridMatcher.rankProducts({
        queryEmbedding,
        detectedAttributes,
        catalog: itemsUnderBudget,
        enforceStrictGrouping: false
      }).slice(0, 6);
    }

    // 3. Set B: Similar Options Above Budget
    // (Preserves color/material/category preference, but explicitly identified as above budget)
    let aboveBudgetAlternatives = [];
    let lowestAboveBudgetPrice = null;

    if (maxPrice) {
      let candidatesAbove = sameCategoryItems
        .filter(p => p.price > maxPrice)
        .filter(p => {
          if (colors.length) {
            return Array.isArray(p.colors) && p.colors.some(c =>
              colors.some(fc => c.toLowerCase().includes(fc.toLowerCase()) || fc.toLowerCase().includes(c.toLowerCase()))
            );
          }
          return true;
        });

      // If strict color filter returned no candidates, relax color to surface same-category items
      if (candidatesAbove.length === 0) {
        candidatesAbove = sameCategoryItems.filter(p => p.price > maxPrice);
      }

      if (candidatesAbove.length > 0) {
        lowestAboveBudgetPrice = Math.min(...candidatesAbove.map(p => p.price));
        aboveBudgetAlternatives = hybridMatcher.rankProducts({
          queryEmbedding,
          detectedAttributes,
          catalog: candidatesAbove,
          enforceStrictGrouping: false
        }).slice(0, 4).map(p => ({ ...p, isAboveBudget: true }));
      }
    }

    // 4. Actionable Adjustment Controls
    const actionableAdjustments = [];

    if (colors.length > 0) {
      actionableAdjustments.push({
        id: 'adj_remove_color',
        label: `Remove color filter (${colors.join(', ')})`,
        filterKey: 'colors',
        newValue: [],
        type: 'remove'
      });
    }

    if (materials.length > 0) {
      actionableAdjustments.push({
        id: 'adj_remove_material',
        label: `Explore all materials`,
        filterKey: 'materials',
        newValue: [],
        type: 'remove'
      });
    }

    if (maxPrice && lowestAboveBudgetPrice) {
      actionableAdjustments.push({
        id: 'adj_increase_budget',
        label: `Increase budget to ${formatNaira(lowestAboveBudgetPrice)}`,
        filterKey: 'maxPrice',
        newValue: lowestAboveBudgetPrice,
        type: 'modify'
      });
    } else if (maxPrice) {
      actionableAdjustments.push({
        id: 'adj_remove_budget',
        label: `Remove price cap`,
        filterKey: 'maxPrice',
        newValue: null,
        type: 'remove'
      });
    }

    if (minScore > 0) {
      actionableAdjustments.push({
        id: 'adj_lower_min_score',
        label: `Lower minimum match score`,
        filterKey: 'minScore',
        newValue: 0,
        type: 'modify'
      });
    }

    actionableAdjustments.push({
      id: 'adj_reset_all',
      label: 'Reset all filters',
      filterKey: 'all',
      newValue: null,
      type: 'reset'
    });

    return {
      diagnosticReason,
      relaxedWithinBudget,
      aboveBudgetAlternatives,
      actionableAdjustments,
      hasAlternatives: relaxedWithinBudget.length > 0 || aboveBudgetAlternatives.length > 0
    };
  }
}

export const recommendationService = new RecommendationService();

