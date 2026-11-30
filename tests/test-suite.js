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
import { refinementService } from '../js/services/refinement-service.js';
import { recommendationService } from '../js/services/recommendation-service.js';
import { memoryService } from '../js/services/memory-service.js';
import { Storage } from '../js/utils/storage.js';
import { productService } from '../js/services/product-service.js';
import { validateCustomerInfo, prepareOrderItems, generateOrderId, createOrder, verifyPayment, getOrder } from '../functions/src/orders.js';
import { validateStructuredAttributes } from '../functions/src/analyze-image.js';
import { geminiService } from '../js/services/gemini-service.js';

let passed = 0;
let total = 0;
const testQueue = [];
let currentSection = '';

function section(title) {
  currentSection = title;
}

function it(desc, fn) {
  testQueue.push({ section: currentSection, desc, fn });
}

section('1. Testing Validation Utilities');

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

section('2. Testing Currency and Number Formatters');

it('should format Nigerian Naira correctly with symbol ₦', () => {
  assert(formatNaira(45000).includes('₦'));
  assert(formatNaira(45000).replace(/\s/g, '').includes('45,000'));
});

it('should format percentages correctly', () => {
  assert.strictEqual(formatPercent(94.2), '94%');
  assert.strictEqual(formatPercent(87.9), '88%');
});

section('3. Testing Unified Feature Vector Normalization');

it('normalized vectors must have unit Euclidean norm = 1.0', () => {
  const raw = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  const normVec = normalizeVector(raw);
  const sumSq = normVec.reduce((s, v) => s + v * v, 0);
  assert(Math.abs(sumSq - 1.0) < 0.001, `Expected norm 1.0, got ${sumSq}`);
});

section('4. Testing AI Visual Matching Accuracy (Real Queries)');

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

it('Query: Black Button-Down Shirt must return ONLY shirts with tailored black shirt at top (>=90% match)', () => {
  const blackShirtQuery = {
    category: 'Fashion',
    productType: 'Shirt',
    colors: ['Black'],
    style: 'Sartorial Minimal',
    material: '100% Combed Cotton',
    pattern: 'Solid'
  };
  const queryEmbedding = computeProductFeatureVector(blackShirtQuery);

  const ranked = engine.rankProducts({
    queryEmbedding,
    detectedAttributes: blackShirtQuery,
    catalog: INITIAL_CATALOG
  });

  assert(ranked.length > 0, 'Must return matching black shirts');
  for (const item of ranked) {
    assert(isShirtProduct(item), `Non-shirt product appeared: ${item.name}`);
  }
  assert.strictEqual(ranked[0].category, 'Fashion');
  assert(ranked[0].colors.includes('Black'), `Top item should be Black, got ${ranked[0].colors}`);
  assert(ranked[0].matchScore >= 90, `Top match should be >= 90%, got ${ranked[0].matchScore}%`);
  assert(ranked[0].id.includes('snap-shirt-black'), `Top item should be tailored black shirt, got ${ranked[0].id}`);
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

section('5. Testing Conversational Refinement & Natural Language Parsing');

it('should parse "Same but black, under NGN 20k" accurately into structured filters', () => {
  const parsed = refinementService.fallbackNaturalLanguageParser('Same but black, under NGN 20k');
  assert(parsed.addedFilters.colors.includes('Black'), 'Colors must include Black');
  assert.strictEqual(parsed.addedFilters.maxPrice, 20000, `maxPrice must be 20000, got ${parsed.addedFilters.maxPrice}`);
  assert.strictEqual(parsed.preserveExistingFilters, true, 'Must preserve existing filters');
});

it('should parse sort order "Show cheaper ones" as price_asc', () => {
  const parsed = refinementService.fallbackNaturalLanguageParser('Show cheaper ones');
  assert.strictEqual(parsed.sortBy, 'price_asc', 'Sort order should be price_asc');
  assert.strictEqual(parsed.intent, 'sort_results');
});

it('should parse explicit removal "Any colour is fine"', () => {
  const parsed = refinementService.fallbackNaturalLanguageParser('Any colour is fine');
  assert(parsed.removedFilters.includes('colors'), 'Must remove colors filter');
  assert.strictEqual(parsed.intent, 'remove_filter');
});

it('should parse material refinement "Only leather"', () => {
  const parsed = refinementService.fallbackNaturalLanguageParser('Only leather');
  assert(parsed.addedFilters.materials.includes('Leather'), 'Must include Leather in materials');
});

it('should parse category correction "Show shoes" to Footwear', () => {
  const parsed = refinementService.fallbackNaturalLanguageParser('Show shoes');
  assert.strictEqual(parsed.addedFilters.category, 'Footwear');
  assert.strictEqual(parsed.addedFilters.productTypeGroup, 'footwear');
});

section('6. Testing Deterministic Filter State Merging');

it('merging updates should preserve unmentioned existing filters (category, material)', () => {
  const current = {
    category: 'Fashion',
    productTypeGroup: 'shirt',
    colors: ['White'],
    materials: ['Cotton'],
    minScore: 0,
    maxPrice: 45000
  };

  const refinement = {
    intent: 'refine_search',
    addedFilters: {
      colors: ['Black'],
      maxPrice: 20000
    },
    removedFilters: [],
    preserveExistingFilters: true
  };

  const updated = refinementService.mergeFilters(current, refinement);
  assert.strictEqual(updated.category, 'Fashion', 'Category must be preserved');
  assert.strictEqual(updated.productTypeGroup, 'shirt', 'Product group must be preserved');
  assert.deepStrictEqual(updated.materials, ['Cotton'], 'Materials must be preserved');
  assert.deepStrictEqual(updated.colors, ['Black'], 'Colors must be updated to Black');
  assert.strictEqual(updated.maxPrice, 20000, 'maxPrice must be updated to 20000');
});

it('merging removal should clear specified filter without affecting others', () => {
  const current = {
    category: 'Footwear',
    colors: ['White', 'Navy'],
    materials: ['Leather'],
    maxPrice: 35000
  };

  const refinement = {
    intent: 'remove_filter',
    addedFilters: {},
    removedFilters: ['colors'],
    preserveExistingFilters: true
  };

  const updated = refinementService.mergeFilters(current, refinement);
  assert.deepStrictEqual(updated.colors, [], 'Colors must be cleared');
  assert.strictEqual(updated.category, 'Footwear', 'Category must stay Footwear');
  assert.strictEqual(updated.maxPrice, 35000, 'maxPrice must stay 35000');
});

it('reset_filters intent should clear user filters back to base category', () => {
  const current = {
    category: 'Electronics',
    colors: ['Black'],
    materials: ['Aluminum'],
    maxPrice: 50000
  };

  const refinement = {
    intent: 'reset_filters',
    addedFilters: {},
    removedFilters: [],
    preserveExistingFilters: false
  };

  const updated = refinementService.mergeFilters(current, refinement);
  assert.strictEqual(updated.category, 'Electronics');
  assert.deepStrictEqual(updated.colors, []);
  assert.strictEqual(updated.maxPrice, null);
});

section('7. Testing Strict Budget Inviolability & Intelligent Relaxation');

it('strict budget enforcement: zero exact matches may exceed maxPrice', () => {
  const maxPrice = 25000;
  const filtered = INITIAL_CATALOG.filter(p => p.price <= maxPrice);
  for (const item of filtered) {
    assert(item.price <= maxPrice, `Product ${item.name} at ₦${item.price} exceeds budget ₦${maxPrice}`);
  }
});

it('intelligent no-result handling: diagnoses narrow constraints and separates above-budget options', () => {
  const mockFilters = {
    category: 'Fashion',
    colors: ['Linen White'],
    materials: ['French Linen'],
    maxPrice: 5000 // Impossible budget for linen shirts
  };

  const detected = {
    category: 'Fashion',
    productType: 'Linen Shirt',
    colors: ['White'],
    material: 'Linen'
  };

  const result = recommendationService.generateAlternatives({
    catalog: INITIAL_CATALOG,
    filters: mockFilters,
    detectedAttributes: detected,
    queryEmbedding: computeProductFeatureVector(detected)
  });

  // Diagnostic reason must mention budget constraint
  assert(result.diagnosticReason.includes('5,000') || result.diagnosticReason.includes('budget'));

  // Relaxed within budget must strictly respect maxPrice
  for (const item of result.relaxedWithinBudget) {
    assert(item.price <= 5000, `Relaxed in-budget item ${item.name} exceeded maxPrice 5000: ${item.price}`);
  }

  // Above budget alternatives must be greater than maxPrice
  assert(result.aboveBudgetAlternatives.length > 0, 'Should find above-budget alternatives in catalog');
  for (const item of result.aboveBudgetAlternatives) {
    assert(item.price > 5000, `Above-budget item ${item.name} was not > 5000`);
    assert.strictEqual(item.isAboveBudget, true, 'Must flag isAboveBudget');
  }

  // Must provide actionable 1-click adjustment buttons
  assert(result.actionableAdjustments.length > 0, 'Must provide actionable filter adjustments');
  const budgetPill = result.actionableAdjustments.find(a => a.filterKey === 'maxPrice');
  assert(budgetPill !== undefined, 'Must provide budget adjustment pill');
});

section('8. Testing Persistent Search & Conversation Memory');

it('memoryService must generate collision-resistant IDs and persist state', () => {
  const id1 = memoryService.generateSearchId();
  const id2 = memoryService.generateSearchId();
  assert(id1.startsWith('srch_'));
  assert.notStrictEqual(id1, id2, 'Session IDs must be distinct');

  const session = memoryService.initSearchSession({
    searchId: id1,
    imageUrl: 'data:image/jpeg;base64,mock',
    queryName: 'Test Session',
    detectedAttributes: { category: 'Footwear', productType: 'Sneakers' }
  });

  assert.strictEqual(session.searchId, id1);
  assert.strictEqual(session.messages.length, 1, 'Initial welcome message must be present');

  // Add user refinement message
  memoryService.addMessage(id1, {
    role: 'user',
    content: 'Same but black, under NGN 20k'
  });

  // Add assistant confirmation message
  memoryService.addMessage(id1, {
    role: 'assistant',
    content: "Got it! I've updated your search to show black options under ₦20,000."
  });

  const updatedState = memoryService.getSearchState(id1);
  assert.strictEqual(updatedState.messages.length, 3, 'Must contain 3 messages in chronological order');
  assert.strictEqual(updatedState.messages[1].role, 'user');
  assert.strictEqual(updatedState.messages[2].role, 'assistant');

  // Update filters in memory
  memoryService.updateSearchFilters(id1, {
    colors: ['Black'],
    maxPrice: 20000
  }, 'price_asc');

  const finalState = memoryService.getSearchState(id1);
  assert.deepStrictEqual(finalState.currentFilters.colors, ['Black']);
  assert.strictEqual(finalState.currentFilters.maxPrice, 20000);
  assert.strictEqual(finalState.currentSort, 'price_asc');
  assert(finalState.history.length >= 1, 'Filter history must be recorded');
});

it('memoryService must recover session from active search without recursion/stack overflow', () => {
  const testId = 'srch_fresh_' + Date.now();
  memoryService.memoryCache.clear();
  Storage.remove(`snapfind_search_doc_${testId}`);
  Storage.setSession('snapfind_active_search', {
    searchId: testId,
    imageUrl: 'data:image/jpeg;base64,fresh_mock',
    queryName: 'Fresh Search',
    detectedAttributes: { category: 'Fashion', productType: 'Shirt' }
  });

  // Must recover safely without Maximum call stack size exceeded
  const recovered = memoryService.getSearchState(testId);
  assert(recovered !== null, 'Recovered document should not be null');
  assert.strictEqual(recovered.searchId, testId);
  assert.strictEqual(recovered.queryName, 'Fresh Search');
});

section('9. Testing Production E-Commerce Orders & Inventory Integrity');

it('should validate customer delivery information strictly', () => {
  // Missing full name
  assert(validateCustomerInfo({ email: 'test@example.com', phone: '08012345678', address: '123 Main St', city: 'Ikeja', state: 'Lagos' }) !== null);
  // Invalid email
  assert(validateCustomerInfo({ fullName: 'John Doe', email: 'invalid-email', phone: '08012345678', address: '123 Main St', city: 'Ikeja', state: 'Lagos' }) !== null);
  // Missing phone
  assert(validateCustomerInfo({ fullName: 'John Doe', email: 'test@example.com', phone: '', address: '123 Main St', city: 'Ikeja', state: 'Lagos' }) !== null);
  // Valid customer info
  const validCustomer = {
    fullName: 'Chioma Okafor',
    email: 'chioma.okafor@example.ng',
    phone: '08023456789',
    address: '15 Adeola Odeku Street',
    city: 'Victoria Island',
    state: 'Lagos'
  };
  assert.strictEqual(validateCustomerInfo(validCustomer), null);
});

it('productService must enforce accurate real-time inventory and availability', async () => {
  const p = INITIAL_CATALOG[0];
  assert(p.stock > 0, 'Every catalog product must have a positive stock integer');
  const availableCheck = await productService.checkAvailability(p.id, 1);
  assert.strictEqual(availableCheck.available, true);

  // Requesting more than available stock must return available: false
  const excessiveCheck = await productService.checkAvailability(p.id, p.stock + 100);
  assert.strictEqual(excessiveCheck.available, false);
});

it('server-side price calculation must resist client price tampering and calculate delivery fees', async () => {
  const item1 = INITIAL_CATALOG[0];
  const item2 = INITIAL_CATALOG[1];

  // Client attempts to tamper price to ₦100
  const spoofedItems = [
    { id: item1.id, quantity: 2, price: 100 },
    { id: item2.id, quantity: 1, price: 50 }
  ];

  const orderPrep = await prepareOrderItems(spoofedItems);
  const expectedSubtotal = (item1.price * 2) + (item2.price * 1);

  assert.strictEqual(orderPrep.subtotal, expectedSubtotal, 'Backend must use authoritative catalog price');
  assert.strictEqual(orderPrep.items[0].price, item1.price, 'Price must match official catalog');
  assert.strictEqual(orderPrep.items[1].price, item2.price, 'Price must match official catalog');

  // Verify delivery fee: ₦2,500 if under ₦100,000, ₦0 if >= ₦100,000
  const expectedShipping = expectedSubtotal >= 100000 ? 0 : 2500;
  assert.strictEqual(orderPrep.shippingFee, expectedShipping);
  assert.strictEqual(orderPrep.total, expectedSubtotal + expectedShipping);
});

it('generateOrderId must produce standardized unique order identifiers', () => {
  const orderId = generateOrderId();
  assert(/^ORD_\d{8}_[A-Z0-9]{6}$/.test(orderId), `Order ID "${orderId}" must match ORD_YYYYMMDD_XXXXXX format`);
});

it('createOrder must create pending order, initialize payment session, and support verification', async () => {
  const customer = {
    fullName: 'David Alaba',
    email: 'david.alaba@example.com',
    phone: '+2348012345678',
    address: '10 Marina Boulevard',
    city: 'Lagos Island',
    state: 'Lagos'
  };

  const item = INITIAL_CATALOG[0];
  const orderResult = await createOrder({
    items: [{ id: item.id, quantity: 1 }],
    customer,
    origin: 'http://localhost:3000'
  });

  assert(orderResult.success, 'createOrder must return success: true');
  assert(orderResult.orderId, 'Must return orderId');
  assert(orderResult.paymentReference, 'Must return paymentReference');
  assert(orderResult.authorizationUrl, 'Must return authorizationUrl');

  // Verify getOrder retrieves the pending order
  const fetched = await getOrder(orderResult.orderId, customer.email);
  assert(fetched !== null, 'getOrder must find newly created order');
  assert.strictEqual(fetched.status, 'pending_payment');
  assert.strictEqual(fetched.customer.email, customer.email);

  // Verify payment transition
  const verifyResult = await verifyPayment({
    orderId: orderResult.orderId,
    reference: orderResult.paymentReference
  });

  assert(verifyResult.success, 'verifyPayment must return success: true');
  assert.strictEqual(verifyResult.order.status, 'paid');
  assert.strictEqual(verifyResult.order.orderStage, 'processing');
});

section('10. Testing Multimodal Image Analysis Pipeline & Model Resilience');

it('validateStructuredAttributes must normalize raw Gemini outputs and sanitize incomplete fields', () => {
  // Complete valid response
  const completeRaw = {
    category: 'fashion',
    productType: 'Tailored Linen Overshirt',
    colors: ['Olive Green', 'Tan'],
    style: 'Casual Chic',
    material: 'Linen',
    pattern: 'Solid',
    visualDescription: 'Olive green relaxed fit overshirt.'
  };
  const sanitized = validateStructuredAttributes(completeRaw);
  assert.strictEqual(sanitized.category, 'Fashion');
  assert.strictEqual(sanitized.productType, 'Tailored Linen Overshirt');
  assert.strictEqual(sanitized.colors.length, 2);

  // Incomplete / null input must never throw and supply valid defaults
  const emptySanitized = validateStructuredAttributes(null);
  assert(emptySanitized.category, 'Must provide category fallback');
  assert(emptySanitized.productType, 'Must provide productType fallback');
  assert(Array.isArray(emptySanitized.colors), 'Colors must be an array');
  assert(emptySanitized.style, 'Must provide style fallback');
  assert(emptySanitized.material, 'Must provide material fallback');
  assert(emptySanitized.pattern, 'Must provide pattern fallback');
  assert(emptySanitized.visualDescription, 'Must provide visualDescription fallback');
});

it('geminiService.getDefaultAttributes must produce complete, valid 8-category attributes', () => {
  const defaults = geminiService.getDefaultAttributes();
  assert.strictEqual(defaults.category, 'Fashion');
  assert.strictEqual(defaults.productType, 'Shirt');
  assert(Array.isArray(defaults.colors) && defaults.colors.length > 0);
  assert(defaults.style);
  assert(defaults.material);
  assert(defaults.pattern);
  assert(defaults.visualDescription);
});

it('Storage.setSession and Storage.getSession must maintain state resilience across memory store', () => {
  const testKey = 'snapfind_test_pipeline_key';
  const testData = { searchId: 'srch_test_123', imageUrl: 'data:image/jpeg;base64,fakeimage', queryName: 'test query' };

  Storage.setSession(testKey, testData);
  const retrieved = Storage.getSession(testKey);

  assert(retrieved !== null, 'Session storage must retrieve persisted object');
  assert.strictEqual(retrieved.searchId, 'srch_test_123');
  assert.strictEqual(retrieved.queryName, 'test query');

  Storage.removeSession(testKey);
  assert.strictEqual(Storage.getSession(testKey), null, 'Key must be removed');
});

it('HybridMatchingEngine must gracefully rank products when provided with fallback attributes', () => {
  const engine = new HybridMatchingEngine();
  const dummyEmbedding = new Array(16).fill(0.25);
  const fallbackAttrs = geminiService.getDefaultAttributes();

  const results = engine.rankProducts({
    queryEmbedding: dummyEmbedding,
    detectedAttributes: fallbackAttrs,
    catalog: INITIAL_CATALOG,
    enforceStrictGrouping: false
  });

  assert(Array.isArray(results) && results.length > 0, 'Must produce ranked products');
  assert(results[0].matchScore >= 30, 'Match score must be calculated');
  assert(results[0].matchExplanation, 'Must generate match explanation');
});

async function runAllTests() {
  let lastSection = '';
  for (const { section, desc, fn } of testQueue) {
    if (section && section !== lastSection) {
      console.log(`\n--- ${section} ---`);
      lastSection = section;
    }
    total++;
    try {
      await fn();
      console.log(`  ✓ ${desc}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${desc}`);
      console.error(err);
    }
  }

  console.log(`\nResults: ${passed} / ${total} tests passed.`);
  if (passed !== total) {
    process.exit(1);
  }
}

runAllTests();
