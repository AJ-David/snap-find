/**
 * SnapFind — Product Classification & Semantic Taxonomy
 * Maps product types, categories, and titles into canonical semantic groups
 * to ensure strict product discovery boundaries (e.g. searching a shirt returns only shirts).
 */

export const PRODUCT_GROUPS = {
  SHIRT: 'shirt',
  PANTS: 'pants',
  OUTERWEAR: 'outerwear',
  DRESS: 'dress',
  FOOTWEAR: 'footwear',
  AUDIO: 'audio',
  WATCH: 'watch',
  BAG: 'bag',
  EYEWEAR: 'eyewear',
  FURNITURE_SEATING: 'furniture_seating',
  FURNITURE_SURFACE: 'furniture_surface',
  BEAUTY: 'beauty',
  HOME_DECOR: 'home_decor',
  OTHER: 'other'
};

export const GROUP_DISPLAY_NAMES = {
  [PRODUCT_GROUPS.SHIRT]: 'Shirts & Tops',
  [PRODUCT_GROUPS.PANTS]: 'Pants & Trousers',
  [PRODUCT_GROUPS.OUTERWEAR]: 'Jackets & Outerwear',
  [PRODUCT_GROUPS.DRESS]: 'Dresses & Skirts',
  [PRODUCT_GROUPS.FOOTWEAR]: 'Footwear & Sneakers',
  [PRODUCT_GROUPS.AUDIO]: 'Headphones & Audio',
  [PRODUCT_GROUPS.WATCH]: 'Watches & Timepieces',
  [PRODUCT_GROUPS.BAG]: 'Bags & Totes',
  [PRODUCT_GROUPS.EYEWEAR]: 'Sunglasses & Eyewear',
  [PRODUCT_GROUPS.FURNITURE_SEATING]: 'Chairs & Seating',
  [PRODUCT_GROUPS.FURNITURE_SURFACE]: 'Tables & Surfaces',
  [PRODUCT_GROUPS.BEAUTY]: 'Skincare & Fragrance',
  [PRODUCT_GROUPS.HOME_DECOR]: 'Home & Decor',
  [PRODUCT_GROUPS.OTHER]: 'Products'
};

function hasWord(text, word) {
  const regex = new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`, 'i');
  return regex.test(text);
}

/**
 * Detects the canonical product group from productType, category, and name
 * @param {string} productType
 * @param {string} category
 * @param {string} name
 * @returns {string}
 */
export function detectProductGroup(productType = '', category = '', name = '') {
  const combined = `${productType} ${name} ${category}`.toLowerCase();

  // Watch / Eyewear / Audio / Footwear takes precedence if in Accessories/Footwear/Electronics
  if (
    hasWord(combined, 'watch') ||
    hasWord(combined, 'chronograph') ||
    hasWord(combined, 'timepiece')
  ) {
    return PRODUCT_GROUPS.WATCH;
  }

  if (
    hasWord(combined, 'sunglasses') ||
    hasWord(combined, 'eyewear') ||
    hasWord(combined, 'glasses') ||
    hasWord(combined, 'shades')
  ) {
    return PRODUCT_GROUPS.EYEWEAR;
  }

  if (
    hasWord(combined, 'headphone') ||
    hasWord(combined, 'headphones') ||
    hasWord(combined, 'earbud') ||
    hasWord(combined, 'earbuds') ||
    hasWord(combined, 'speaker') ||
    hasWord(combined, 'audio') ||
    hasWord(combined, 'soundbar')
  ) {
    return PRODUCT_GROUPS.AUDIO;
  }

  if (
    hasWord(combined, 'shoe') ||
    hasWord(combined, 'shoes') ||
    hasWord(combined, 'sneaker') ||
    hasWord(combined, 'sneakers') ||
    hasWord(combined, 'boot') ||
    hasWord(combined, 'boots') ||
    hasWord(combined, 'loafer') ||
    hasWord(combined, 'loafers') ||
    hasWord(combined, 'sandal') ||
    hasWord(combined, 'sandals') ||
    hasWord(combined, 'runner') ||
    hasWord(combined, 'footwear')
  ) {
    return PRODUCT_GROUPS.FOOTWEAR;
  }

  if (
    hasWord(combined, 'bag') ||
    hasWord(combined, 'tote') ||
    hasWord(combined, 'backpack') ||
    hasWord(combined, 'crossbody') ||
    hasWord(combined, 'duffel') ||
    hasWord(combined, 'wallet')
  ) {
    return PRODUCT_GROUPS.BAG;
  }

  // 1. Shirts & Tops (high priority clothing distinction)
  if (
    hasWord(combined, 'shirt') ||
    hasWord(combined, 'shirts') ||
    hasWord(combined, 't-shirt') ||
    hasWord(combined, 'tshirt') ||
    hasWord(combined, 't-shirts') ||
    hasWord(combined, 'tee') ||
    hasWord(combined, 'tees') ||
    hasWord(combined, 'polo') ||
    hasWord(combined, 'henley') ||
    hasWord(combined, 'overshirt') ||
    hasWord(combined, 'button-down') ||
    hasWord(combined, 'blouse') ||
    hasWord(combined, 'top') ||
    hasWord(combined, 'chambray') ||
    hasWord(combined, 'crewneck')
  ) {
    return PRODUCT_GROUPS.SHIRT;
  }

  // 2. Pants & Bottoms
  if (
    hasWord(combined, 'pant') ||
    hasWord(combined, 'pants') ||
    hasWord(combined, 'trouser') ||
    hasWord(combined, 'trousers') ||
    hasWord(combined, 'jean') ||
    hasWord(combined, 'jeans') ||
    hasWord(combined, 'chino') ||
    hasWord(combined, 'chinos') ||
    hasWord(combined, 'cargo') ||
    hasWord(combined, 'shorts')
  ) {
    return PRODUCT_GROUPS.PANTS;
  }

  // 3. Dresses & Skirts
  if (hasWord(combined, 'dress') || hasWord(combined, 'skirt') || hasWord(combined, 'gown')) {
    return PRODUCT_GROUPS.DRESS;
  }

  // 4. Outerwear / Layers
  if (
    hasWord(combined, 'jacket') ||
    hasWord(combined, 'coat') ||
    hasWord(combined, 'blazer') ||
    hasWord(combined, 'hoodie') ||
    hasWord(combined, 'sweater') ||
    hasWord(combined, 'cardigan') ||
    hasWord(combined, 'vest') ||
    hasWord(combined, 'pullover') ||
    hasWord(combined, 'parka') ||
    hasWord(combined, 'bomber')
  ) {
    return PRODUCT_GROUPS.OUTERWEAR;
  }

  // Seating
  if (
    hasWord(combined, 'chair') ||
    hasWord(combined, 'armchair') ||
    hasWord(combined, 'sofa') ||
    hasWord(combined, 'couch') ||
    hasWord(combined, 'stool') ||
    hasWord(combined, 'bench')
  ) {
    return PRODUCT_GROUPS.FURNITURE_SEATING;
  }

  // Tables & Surfaces
  if (
    hasWord(combined, 'table') ||
    hasWord(combined, 'desk') ||
    hasWord(combined, 'credenza') ||
    hasWord(combined, 'shelf') ||
    hasWord(combined, 'shelving') ||
    hasWord(combined, 'cabinet')
  ) {
    return PRODUCT_GROUPS.FURNITURE_SURFACE;
  }

  // Beauty & Skincare
  if (
    hasWord(combined, 'serum') ||
    hasWord(combined, 'cream') ||
    hasWord(combined, 'perfume') ||
    hasWord(combined, 'fragrance') ||
    hasWord(combined, 'skincare') ||
    hasWord(combined, 'lotion') ||
    hasWord(combined, 'cleanser') ||
    hasWord(combined, 'cosmetic') ||
    category.toLowerCase().includes('beauty')
  ) {
    return PRODUCT_GROUPS.BEAUTY;
  }

  // Home & Lifestyle Decor
  if (
    hasWord(combined, 'vase') ||
    hasWord(combined, 'candle') ||
    hasWord(combined, 'blanket') ||
    hasWord(combined, 'planter') ||
    hasWord(combined, 'ceramic') ||
    hasWord(combined, 'mug') ||
    category.toLowerCase().includes('home')
  ) {
    return PRODUCT_GROUPS.HOME_DECOR;
  }

  return PRODUCT_GROUPS.OTHER;
}

/**
 * Checks if a product or query is specifically a shirt/top
 * @param {Object} item
 * @returns {boolean}
 */
export function isShirtProduct(item) {
  if (!item) return false;
  const group = detectProductGroup(item.productType, item.category, item.name);
  return group === PRODUCT_GROUPS.SHIRT;
}

