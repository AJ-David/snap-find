/**
 * SnapFind — Automated Test Suite with Deep AI Accuracy Tests
 */
import assert from 'assert';
import { validateImageFile } from '../js/utils/validation.js';
import { formatNaira, formatPercent } from '../js/utils/formatters.js';
import { HybridMatchingEngine } from '../js/services/search-service.js';
import { computeProductFeatureVector, normalizeVector } from '../js/services/visual-feature-extractor.js';
import { INITIAL_CATALOG } from '../js/data/catalog.js';
import { isShirtProduct, detectProductGroup, PRODUCT_GROUPS } from '../js/utils/taxonomy.js';

let passed = 0;
let total = 0;

function it(desc, fn) {
  total++;
  try {
    fn();
    console.log(`  ✓ ${desc}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${desc}`);
    console.error(err);
  }
}

console.log('\n--- 1. Testing Validation Utilities ---');

it('should reject non-image file formats', () => {
  const fakePdf = { name: 'document.pdf', type: 'application/pdf', size: 1024 };
  const res = validateImageFile(fakePdf);
  assert.strictEqual(res.valid, false);
});

it('should reject files exceeding 10MB', () => {
  const largeImg = { name: 'photo.jpg', type: 'image/jpeg', size: 12 * 1024 * 1024 };
  const res = validateImageFile(largeImg);
  assert.strictEqual(res.valid, false);
});

it('should accept valid JPG, PNG, and WEBP under 10MB', () => {
  assert.strictEqual(validateImageFile({ name: 'pic.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 }).valid, true);
  assert.strictEqual(validateImageFile({ name: 'pic.png', type: 'image/png', size: 5 * 1024 * 1024 }).valid, true);
  assert.strictEqual(validateImageFile({ name: 'pic.webp', type: 'image/webp', size: 8 * 1024 * 1024 }).valid, true);
});

console.log('\n--- 2. Testing Currency and Number Formatters ---');

it('should format Nigerian Naira correctly with symbol ₦', () => {
  assert(formatNaira(45000).includes('₦'));
  assert(formatNaira(45000).replace(/\s/g, '').includes('45,000'));
});

it('should format percentages correctly', () => {
  assert.strictEqual(formatPercent(94.2), '94%');
  assert.strictEqual(formatPercent(87.9), '88%');
});

console.log('\n--- 3. Testing Unified Feature Vector Normalization ---');

it('normalized vectors must have unit Euclidean norm = 1.0', () => {
  const raw = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  const normVec = normalizeVector(raw);
  const sumSq = normVec.reduce((s, v) => s + v * v, 0);
  assert(Math.abs(sumSq - 1.0) < 0.001, `Expected norm 1.0, got ${sumSq}`);
});

console.log('\n--- 4. Testing AI Visual Matching Accuracy (Real Queries) ---');

const engine = new HybridMatchingEngine();

it('Query: White Sneaker must accurately rank Footwear at the top (>85% match)', () => {
  const detected = {
    category: 'Footwear',
    productType: 'Sneakers',
    colors: ['White', 'Beige'],
    style: 'Minimalist',
    material: 'Leather & Mesh',
    pattern: 'Solid'
  };
  const queryEmbedding = computeProductFeatureVector(detected);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: detected,
    catalog: INITIAL_CATALOG
  });

  // Top 3 products MUST be Footwear
  assert.strictEqual(ranked[0].category, 'Footwear', `Top match should be Footwear, got ${ranked[0].category}`);
  assert.strictEqual(ranked[1].category, 'Footwear', `Second match should be Footwear, got ${ranked[1].category}`);
  assert(ranked[0].matchScore >= 88, `Top match score should be >= 88%, got ${ranked[0].matchScore}%`);
  // Top product should be AeroGlide White Runner or similar white sneaker
  assert(ranked[0].name.toLowerCase().includes('white') || ranked[0].name.toLowerCase().includes('runner') || ranked[0].name.toLowerCase().includes('court'));
});

it('Query: Wireless Studio Headphones must rank Electronics headphones at top', () => {
  const detected = {
    category: 'Electronics',
    productType: 'Headphones',
    colors: ['Black', 'Gold'],
    style: 'Modern',
    material: 'Metal & Matte Plastic',
    pattern: 'Solid'
  };
  const queryEmbedding = computeProductFeatureVector(detected);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: detected,
    catalog: INITIAL_CATALOG
  });

  assert.strictEqual(ranked[0].category, 'Electronics');
  assert(ranked[0].productType.toLowerCase().includes('headphone') || ranked[0].name.toLowerCase().includes('headphone'));
  assert(ranked[0].matchScore >= 88);
});

it('Query: Brown Leather Tote Bag must rank Leather Bags / Accessories at top', () => {
  const detected = {
    category: 'Accessories',
    productType: 'Bag',
    colors: ['Cognac Brown', 'Tan'],
    style: 'Artisanal Luxury',
    material: 'Vegetable-Tanned Leather',
    pattern: 'Natural Grain'
  };
  const queryEmbedding = computeProductFeatureVector(detected);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: detected,
    catalog: INITIAL_CATALOG
  });

  assert.strictEqual(ranked[0].category, 'Accessories');
  assert(ranked[0].name.toLowerCase().includes('tote') || ranked[0].name.toLowerCase().includes('leather'));
  assert(ranked[0].matchScore >= 85);
});

it('Query: Solid Oak Lounge Chair must rank Furniture at top', () => {
  const detected = {
    category: 'Furniture',
    productType: 'Armchair',
    colors: ['Oak Wood', 'Charcoal'],
    style: 'Mid-Century Modern',
    material: 'Solid Wood & Fabric',
    pattern: 'Woven'
  };
  const queryEmbedding = computeProductFeatureVector(detected);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: detected,
    catalog: INITIAL_CATALOG
  });

  assert.strictEqual(ranked[0].category, 'Furniture');
  assert(ranked[0].name.toLowerCase().includes('armchair') || ranked[0].name.toLowerCase().includes('lounge'));
  assert(ranked[0].matchScore >= 85);
});

it('Query: Shirt must return ONLY shirts (100% of returned products must be shirts)', () => {
  const shirtQuery = {
    category: 'Fashion',
    productType: 'Shirt',
    colors: ['White'],
    style: 'Sartorial Minimal',
    material: 'Cotton',
    pattern: 'Solid'
  };
  const queryEmbedding = computeProductFeatureVector(shirtQuery);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: shirtQuery,
    catalog: INITIAL_CATALOG
  });

  assert(ranked.length > 0, 'Must return matching shirts');
  for (const item of ranked) {
    assert(
      isShirtProduct(item),
      `Non-shirt product appeared in results: ${item.name} (${item.productType}, ${item.category})`
    );
  }
  // Top product should be a white shirt
  assert(ranked[0].colors.includes('White') || ranked[0].colors.includes('Off-White'));
  assert(ranked[0].matchScore >= 90, `Top match should be >= 90%, got ${ranked[0].matchScore}%`);
});

it('Query: T-Shirt must return ONLY shirts and tops', () => {
  const teeQuery = {
    category: 'Fashion',
    productType: 'T-Shirt',
    colors: ['Black'],
    style: 'Urban Minimal',
    material: 'Heavy Cotton',
    pattern: 'Solid'
  };
  const queryEmbedding = computeProductFeatureVector(teeQuery);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: teeQuery,
    catalog: INITIAL_CATALOG
  });

  assert(ranked.length > 0, 'Must return matching shirts/tees');
  for (const item of ranked) {
    assert(isShirtProduct(item), `Non-shirt product appeared: ${item.name}`);
  }
  assert(ranked[0].colors.includes('Black') || ranked[0].colors.includes('Charcoal'));
  assert(ranked[0].matchScore >= 90);
});

it('Cross-category mismatch penalty must keep unrelated categories from dominating', () => {
  const shoeQuery = {
    category: 'Footwear',
    colors: ['White'],
    style: 'Minimalist'
  };
  const queryEmbedding = computeProductFeatureVector(shoeQuery);

  // 1. With strict scoping enabled (default for visual search), furniture is completely excluded
  const strictRanked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: shoeQuery,
    catalog: INITIAL_CATALOG,
    enforceStrictGrouping: true
  });
  const strictFurniture = strictRanked.filter(p => p.category === 'Furniture');
  assert.strictEqual(strictFurniture.length, 0, 'No furniture items should appear in strict footwear search');

  // 2. With strict scoping disabled, furniture score is capped low
  const unScopedRanked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: shoeQuery,
    catalog: INITIAL_CATALOG,
    enforceStrictGrouping: false
  });
  const furnitureItems = unScopedRanked.filter(p => p.category === 'Furniture');
  assert(furnitureItems.length > 0);
  assert(furnitureItems[0].matchScore < 50, `Cross-category furniture item scored too high: ${furnitureItems[0].matchScore}`);
});

console.log(`\nResults: ${passed} / ${total} tests passed.`);
if (passed !== total) {
  process.exit(1);
}
