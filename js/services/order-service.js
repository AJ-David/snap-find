/**
 * SnapFind — Frontend Order & Payment Client Service
 * Communicates with backend Express/Cloud Functions endpoints for orders and payments.
 */
import { getEnv } from '../config/firebase.js';

// Base API URL resolver (handles Vercel services rewrite /api, Cloud Functions emulator, or production)
const API_BASE = getEnv('VITE_FUNCTIONS_URL', '') || '';

export class OrderService {
  /**
   * Initializes order and obtains Paystack authorization
   * @param {Object} payload { items: Array, customer: Object }
   * @returns {Promise<Object>}
   */
  async createOrder({ items, customer }) {
    const url = `${API_BASE}/api/create-order`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, customer })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Failed to initialize order.');
    }

    return data;
  }

  /**
   * Confirms payment with backend verification
   * @param {Object} payload { orderId: string, reference: string }
   * @returns {Promise<Object>}
   */
  async verifyPayment({ orderId, reference }) {
    const url = `${API_BASE}/api/verify-payment`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, reference })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Payment verification failed.');
    }

    return data;
  }

  /**
   * Retrieves order status for tracking & confirmation
   * @param {string} orderId
   * @param {string} [email]
   * @returns {Promise<Object>}
   */
  async getOrder(orderId, email = null) {
    let url = `${API_BASE}/api/order/${encodeURIComponent(orderId)}`;
    if (email) {
      url += `?email=${encodeURIComponent(email)}`;
    }

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Could not retrieve order details.');
    }

    return data.order;
  }
}

export const orderService = new OrderService();
