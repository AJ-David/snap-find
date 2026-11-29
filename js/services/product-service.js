/**
 * SnapFind — Product Service
 * Retrieves products, manages category filtering, and finds related products.
 */
import { INITIAL_CATALOG } from '../data/catalog.js';

class ProductService {
  constructor() {
    this.catalog = [...INITIAL_CATALOG];
  }

  /**
   * Returns all catalog products
   * @returns {Promise<Array>}
   */
  async getAllProducts() {
    return [...this.catalog];
  }

  /**
   * Retrieves single product by ID
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async getProductById(id) {
    if (!id) return null;
    const found = this.catalog.find(p => p.id === id);
    return found ? { ...found } : null;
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
