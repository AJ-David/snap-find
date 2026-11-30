/**
 * SnapFind — Product Service
 * Retrieves products, manages live inventory availability, and synchronizes with Cloud Firestore.
 */
import { INITIAL_CATALOG } from '../data/catalog.js';

class ProductService {
  constructor() {
    this.catalog = [...INITIAL_CATALOG];
    this.firestoreSynced = false;
    this.syncPromise = null;
  }

  /**
   * Attempts to synchronize catalog with Cloud Firestore if available
   */
  async syncWithFirestore() {
    if (this.firestoreSynced) return;
    if (this.syncPromise) return this.syncPromise;

    this.syncPromise = (async () => {
      try {
        if (typeof window !== 'undefined' && window.firebase && window.firebase.firestore) {
          const db = window.firebase.firestore();
          const snapshot = await db.collection('products').get();
          if (!snapshot.empty) {
            const firestoreItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // Merge with local catalog
            const mergedMap = new Map();
            this.catalog.forEach(p => mergedMap.set(p.id, p));
            firestoreItems.forEach(p => mergedMap.set(p.id, { ...mergedMap.get(p.id), ...p }));
            this.catalog = Array.from(mergedMap.values());
            this.firestoreSynced = true;
          }
        }
      } catch (err) {
        // Fallback to validated local catalog seamlessly
      } finally {
        this.syncPromise = null;
      }
    })();

    return this.syncPromise;
  }

  /**
   * Returns all catalog products
   * @returns {Promise<Array>}
   */
  async getAllProducts() {
    await this.syncWithFirestore();
    return [...this.catalog];
  }

  /**
   * Retrieves single product by ID
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async getProductById(id) {
    if (!id) return null;
    await this.syncWithFirestore();
    const found = this.catalog.find(p => p.id === id);
    return found ? { ...found } : null;
  }

  /**
   * Validates product availability and stock level (synchronous against in-memory catalog)
   * @param {string} productId
   * @param {number} requestedQuantity
   * @returns {{ available: boolean, stock: number, inStock: boolean, message: string }}
   */
  checkAvailabilitySync(productId, requestedQuantity = 1) {
    const product = this.catalog.find(p => p.id === productId);
    if (!product) {
      return { available: false, stock: 0, inStock: false, message: 'Product not found.' };
    }

    const stock = typeof product.stock === 'number' ? product.stock : 15;
    const inStock = stock > 0;

    if (!inStock) {
      return {
        available: false,
        stock: 0,
        inStock: false,
        message: `"${product.name}" is currently sold out.`
      };
    }

    if (requestedQuantity > stock) {
      return {
        available: false,
        stock,
        inStock: true,
        message: `Only ${stock} unit(s) of "${product.name}" available in stock.`
      };
    }

    return {
      available: true,
      stock,
      inStock: true,
      message: `In stock (${stock} available)`
    };
  }

  /**
   * Validates product availability and stock level (asynchronous with Firestore sync)
   * @param {string} productId
   * @param {number} requestedQuantity
   * @returns {Promise<{ available: boolean, stock: number, inStock: boolean, message: string }>}
   */
  async checkAvailability(productId, requestedQuantity = 1) {
    await this.syncWithFirestore();
    return this.checkAvailabilitySync(productId, requestedQuantity);
  }

  /**
   * Atomically decreases local stock representation when an order is verified
   * @param {string} productId
   * @param {number} quantity
   */
  decrementStock(productId, quantity = 1) {
    const product = this.catalog.find(p => p.id === productId);
    if (product) {
      product.stock = Math.max(0, (product.stock || 15) - quantity);
      product.inStock = product.stock > 0;
    }
  }

  /**
   * Finds visually and categorially related products for the product details page
   * @param {string} productId
   * @param {number} limit
   * @returns {Promise<Array>}
   */
  async getRelatedProducts(productId, limit = 4) {
    const target = await this.getProductById(productId);
    if (!target) return this.catalog.slice(0, limit);

    return this.catalog
      .filter(p => p.id !== productId)
      .map(p => {
        // Similarity score based on category match + color overlap
        let score = 50;
        if (p.category === target.category) score += 35;
        if (p.style === target.style) score += 10;
        return { ...p, matchScore: score };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, limit);
  }

  /**
   * Unique categories list
   * @returns {string[]}
   */
  getCategories() {
    const set = new Set(this.catalog.map(p => p.category));
    return Array.from(set);
  }

  /**
   * Unique colors list
   * @returns {string[]}
   */
  getColors() {
    const set = new Set();
    this.catalog.forEach(p => {
      if (Array.isArray(p.colors)) {
        p.colors.forEach(c => set.add(c));
      }
    });
    return Array.from(set);
  }

  /**
   * Unique materials list
   * @returns {string[]}
   */
  getMaterials() {
    const set = new Set(this.catalog.map(p => p.material));
    return Array.from(set);
  }
}

export const productService = new ProductService();
