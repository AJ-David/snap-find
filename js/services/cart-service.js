/**
 * SnapFind — Shopping Cart Service
 * Manages cart state, handles additions, removals, quantity changes and localStorage persistence.
 */
import { Storage } from '../utils/storage.js';

const CART_STORAGE_KEY = 'snapfind_cart_items';

class CartService {
  constructor() {
    this.items = Storage.get(CART_STORAGE_KEY, []);
    this.listeners = new Set();
  }

  /**
   * Subscribe to cart changes
   * @param {Function} callback
   */
  subscribe(callback) {
    this.listeners.add(callback);
    // Initial call
    callback(this.getItems(), this.getSummary());
    return () => this.listeners.delete(callback);
  }

  notify() {
    Storage.set(CART_STORAGE_KEY, this.items);
    const items = this.getItems();
    const summary = this.getSummary();
    for (const listener of this.listeners) {
      try {
        listener(items, summary);
      } catch (err) {
        console.error('[CartService] Error in listener callback:', err);
      }
    }
  }

  getItems() {
    return [...this.items];
  }

  getItemCount() {
    return this.items.reduce((total, item) => total + (item.quantity || 1), 0);
  }

  getSummary() {
    const totalCount = this.getItemCount();
    const subtotal = this.items.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 1),
      0
    );
    return {
      totalCount,
      subtotal,
      isEmpty: this.items.length === 0
    };
  }

  /**
   * Add a product to the cart
   * @param {Object} product
   * @param {number} quantity
   */
  addItem(product, quantity = 1) {
    if (!product || !product.id) return;

    const existingIndex = this.items.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
      this.items[existingIndex].quantity = (this.items[existingIndex].quantity || 1) + quantity;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        category: product.category,
        quantity: quantity
      });
    }

    this.notify();
  }

  /**
   * Remove an item from the cart completely
   * @param {string} productId
   */
  removeItem(productId) {
    this.items = this.items.filter(item => item.id !== productId);
    this.notify();
  }

  /**
   * Update quantity of an item
   * @param {string} productId
   * @param {number} quantity
   */
  updateQuantity(productId, quantity) {
    const item = this.items.find(i => i.id === productId);
    if (!item) return;

    if (quantity <= 0) {
      this.removeItem(productId);
    } else {
      item.quantity = quantity;
      this.notify();
    }
  }

  /**
   * Clear all items in the cart
   */
  clearCart() {
    this.items = [];
    this.notify();
  }
}

export const cartService = new CartService();
