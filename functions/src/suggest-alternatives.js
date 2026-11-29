/**
 * SnapFind — Backend Intelligent No-Result & Alternative Recommendation Service
 * Executes controlled relaxation logic: preserves category and budget strictly,
 * isolates above-budget alternatives, and provides 1-click filter adjustment actions.
 */
import { matchProducts } from './match-products.js';

export function suggestAlternatives({
  catalog = [],
  failedFilters = {},
  detectedAttributes = null,
  queryEmbedding = null
}) {
  const category = failedFilters.category || detectedAttributes?.category || null;
  const colors = Array.isArray(failedFilters.colors) ? failedFilters.colors : [];
  const materials = Array.isArray(failedFilters.materials) ? failedFilters.materials : [];
  const maxPrice = failedFilters.maxPrice ? Number(failedFilters.maxPrice) : null;

  // 1. Filter by category
  const sameCategoryItems = catalog.filter(p => {
    return category ? (p.category && p.category.toLowerCase() === category.toLowerCase()) : true;
  });

  const itemsUnderBudget = maxPrice
    ? sameCategoryItems.filter(p => p.price <= maxPrice)
    : sameCategoryItems;

  const itemsMatchingColor = colors.length
    ? sameCategoryItems.filter(p => Array.isArray(p.colors) && p.colors.some(c => colors.some(fc => fc.toLowerCase() === c.toLowerCase())))
    : sameCategoryItems;

  // 2. Diagnostic explanation
  let reason = '';
  const constraintDescriptions = [];
  if (colors.length) constraintDescriptions.push(`${colors.join('/')} palette`);
  if (materials.length) constraintDescriptions.push(materials.join(', '));
  if (maxPrice) constraintDescriptions.push(`under ₦${maxPrice.toLocaleString()}`);

  const productLabel = detectedAttributes?.productType || category || 'products';

  if (maxPrice && itemsUnderBudget.length === 0 && sameCategoryItems.length > 0) {
    const minAvailable = Math.min(...sameCategoryItems.map(p => p.price));
    reason = `We couldn't find ${constraintDescriptions.join(' ')} ${productLabel} under your budget of ₦${maxPrice.toLocaleString()}. Similar catalog items start at ₦${minAvailable.toLocaleString()}.`;
  } else if (colors.length && itemsMatchingColor.length === 0) {
    reason = `No ${productLabel} in ${colors.join(', ')} currently match all your active specifications.`;
  } else {
    reason = `Your combination of filters (${constraintDescriptions.join(', ') || 'current criteria'}) is currently too narrow for our catalog inventory.`;
  }

  // 3. Set A: Relaxed Alternatives Within Strict Budget
  let alternativeProducts = [];
  if (itemsUnderBudget.length > 0) {
    alternativeProducts = matchProducts(
      queryEmbedding || [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      detectedAttributes,
      itemsUnderBudget
    ).slice(0, 6);
  }

  // 4. Set B: Similar Options Above Budget
  let aboveBudgetProducts = [];
  let lowestAboveBudgetPrice = null;

  if (maxPrice) {
    const candidatesAbove = sameCategoryItems
      .filter(p => p.price > maxPrice)
      .filter(p => {
        if (colors.length) {
          return Array.isArray(p.colors) && p.colors.some(c => colors.some(fc => fc.toLowerCase() === c.toLowerCase()));
        }
        return true;
      });

    if (candidatesAbove.length > 0) {
      lowestAboveBudgetPrice = Math.min(...candidatesAbove.map(p => p.price));
      aboveBudgetProducts = matchProducts(
        queryEmbedding || [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        detectedAttributes,
        candidatesAbove
      ).slice(0, 4);
    }
  }

  // 5. Actionable relaxation plans
  const relaxations = [];

  if (colors.length > 0) {
    relaxations.push({
      id: 'remove_color',
      label: `Show all colours (${itemsUnderBudget.length} available)`,
      action: 'remove_color',
      field: 'colors'
    });
  }

  if (materials.length > 0) {
    relaxations.push({
      id: 'remove_material',
      label: 'Any material',
      action: 'remove_material',
      field: 'materials'
    });
  }

  if (maxPrice && lowestAboveBudgetPrice && lowestAboveBudgetPrice > maxPrice) {
    relaxations.push({
      id: 'adjust_budget',
      label: `Increase budget to ₦${lowestAboveBudgetPrice.toLocaleString()}`,
      action: 'set_max_price',
      value: lowestAboveBudgetPrice
    });
  } else if (maxPrice) {
    relaxations.push({
      id: 'clear_budget',
      label: 'Remove budget limit',
      action: 'remove_max_price',
      field: 'maxPrice'
    });
  }

  return {
    reason,
    relaxations,
    alternativeProducts,
    aboveBudgetProducts,
    countUnderBudget: alternativeProducts.length,
    countAboveBudget: aboveBudgetProducts.length
  };
}
