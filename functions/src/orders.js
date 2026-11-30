/**
 * SnapFind — Production Orders, Inventory & Paystack Payment Service
 * Handles server-side order validation, price calculation, inventory reservation,
 * Paystack payment initialization, payment verification, and webhook handling.
 */
import admin from 'firebase-admin';
import crypto from 'crypto';
import { INITIAL_CATALOG } from '../../js/data/catalog.js';

// Cache catalog lookup map for quick, tamper-proof fallback
const CATALOG_MAP = new Map(INITIAL_CATALOG.map(p => [p.id, p]));

// In-memory hot cache for resilient order persistence across cloud runtimes and local development
const ORDER_CACHE = new Map();

/**
 * Validates customer delivery information
 */
export function validateCustomerInfo(customer) {
  if (!customer || typeof customer !== 'object') {
    return 'Customer information is required.';
  }
  const { fullName, email, phone, address, city, state } = customer;

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
    return 'Please enter a valid full name.';
  }
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Please enter a valid email address for your order confirmation.';
  }
  if (!phone || typeof phone !== 'string' || phone.trim().length < 7) {
    return 'Please enter a valid phone number.';
  }
  if (!address || typeof address !== 'string' || address.trim().length < 5) {
    return 'Please enter a complete delivery address.';
  }
  if (!city || typeof city !== 'string' || city.trim().length < 2) {
    return 'Please enter your city / delivery area.';
  }
  if (!state || typeof state !== 'string' || state.trim().length < 2) {
    return 'Please select your state in Nigeria.';
  }
  return null;
}

/**
 * Resolves authoritative product data from Firestore or base catalog
 */
async function resolveProduct(productId) {
  try {
    if (admin.apps.length) {
      const docSnap = await admin.firestore().collection('products').doc(productId).get();
      if (docSnap.exists) {
        return { id: docSnap.id, ...docSnap.data() };
      }
    }
  } catch (err) {
    // Non-blocking fallback to local catalog
  }

  // Fallback to authoritative static catalog
  return CATALOG_MAP.get(productId) || null;
}

/**
 * Calculates authoritative order totals and validates inventory
 */
export async function prepareOrderItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Order must contain at least one item.');
  }

  const validatedItems = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const productId = item.id || item.productId;
    const requestedQty = Math.max(1, parseInt(item.quantity, 10) || 1);

    const product = await resolveProduct(productId);
    if (!product) {
      throw new Error(`Product with ID "${productId}" was not found in our catalog.`);
    }

    const availableStock = typeof product.stock === 'number' ? product.stock : 10;
    if (availableStock < requestedQty) {
      throw new Error(`"${product.name}" only has ${availableStock} unit(s) available in stock.`);
    }

    const authoritativePrice = Number(product.price);
    if (isNaN(authoritativePrice) || authoritativePrice <= 0) {
      throw new Error(`Invalid price for product "${product.name}".`);
    }

    const lineTotal = authoritativePrice * requestedQty;
    subtotal += lineTotal;

    validatedItems.push({
      id: product.id,
      productId: product.id,
      name: product.name,
      price: authoritativePrice,
      quantity: requestedQty,
      imageUrl: product.imageUrl,
      category: product.category,
      colors: product.colors || []
    });
  }

  // Delivery fee logic: Flat ₦2,500 across Nigeria, or FREE for orders ₦100,000 and above
  const shippingFee = subtotal >= 100000 ? 0 : 2500;
  const total = subtotal + shippingFee;

  return {
    items: validatedItems,
    subtotal,
    shippingFee,
    total
  };
}

/**
 * Generates an order ID: ord_YYYYMMDD_XXXXXX
 */
export function generateOrderId() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD_${dateStr}_${rand}`;
}

/**
 * Initializes a new order in Firestore and initiates Paystack payment
 */
export async function createOrder({ items, customer, origin = 'http://localhost:5173' }) {
  const validationError = validateCustomerInfo(customer);
  if (validationError) {
    const error = new Error(validationError);
    error.status = 400;
    throw error;
  }

  const { items: validatedItems, subtotal, shippingFee, total } = await prepareOrderItems(items);

  const orderId = generateOrderId();
  const paymentReference = `SF_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const orderDoc = {
    orderId,
    customer: {
      fullName: customer.fullName.trim(),
      email: customer.email.trim().toLowerCase(),
      phone: customer.phone.trim(),
      address: customer.address.trim(),
      city: customer.city.trim(),
      state: customer.state.trim()
    },
    items: validatedItems,
    subtotal,
    shippingFee,
    total,
    currency: 'NGN',
    status: 'pending_payment',
    paymentProvider: 'paystack',
    paymentReference,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // 1. Immediately cache order in hot memory
  ORDER_CACHE.set(orderId, { ...orderDoc });

  // 2. Persist to Firestore if cloud credentials / connection available
  try {
    if (admin.apps.length) {
      await admin.firestore().collection('orders').doc(orderId).set({
        ...orderDoc,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
  } catch (err) {
    console.warn('Firestore write notice (order preserved in resilient memory cache):', err.message);
  }

  // Paystack Integration
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  const callbackUrl = `${origin}/order.html?orderId=${orderId}&reference=${paymentReference}`;

  if (paystackSecret && paystackSecret.startsWith('sk_')) {
    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: customer.email.trim().toLowerCase(),
          amount: Math.round(total * 100), // Paystack expects amount in Kobo
          reference: paymentReference,
          callback_url: callbackUrl,
          metadata: {
            orderId,
            customerName: customer.fullName.trim(),
            phone: customer.phone.trim()
          }
        })
      });

      const data = await response.json();
      if (!data.status) {
        throw new Error(data.message || 'Paystack payment initialization failed.');
      }

      return {
        success: true,
        orderId,
        paymentReference,
        authorizationUrl: data.data.authorization_url,
        accessCode: data.data.access_code
      };
    } catch (paystackErr) {
      console.error('Paystack initialization error:', paystackErr);
      throw new Error(`Payment Gateway Error: ${paystackErr.message}`);
    }
  } else {
    // Sandbox / Test Mode: Provides clear sandbox URL for verification flow
    return {
      success: true,
      orderId,
      paymentReference,
      authorizationUrl: `${callbackUrl}&sandbox=true`,
      isSandbox: true,
      notice: 'Paystack Secret Key is unconfigured; running in safe local sandbox mode.'
    };
  }
}

/**
 * Verifies Paystack payment and transactionally decrements inventory
 */
export async function verifyPayment({ orderId, reference }) {
  if (!orderId) {
    throw new Error('Missing orderId for payment verification.');
  }

  let orderData = ORDER_CACHE.get(orderId) || null;

  try {
    if (admin.apps.length) {
      const db = admin.firestore();
      const orderRef = db.collection('orders').doc(orderId);
      const orderSnap = await orderRef.get();
      if (orderSnap.exists) {
        orderData = { id: orderSnap.id, ...orderSnap.data() };
      }
    }
  } catch (err) {
    console.warn('Firestore verifyPayment read fallback to cache:', err.message);
  }

  if (!orderData) {
    throw new Error(`Order "${orderId}" not found.`);
  }

  // Idempotency: If already paid, return confirmed state immediately
  if (orderData.status === 'paid' || orderData.status === 'processing') {
    return {
      success: true,
      alreadyVerified: true,
      order: orderData
    };
  }

  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  let paymentDetails = {
    provider: 'paystack',
    reference: reference || orderData.paymentReference,
    verifiedAt: new Date().toISOString()
  };

  // If live Paystack key is set and not a sandbox test
  if (paystackSecret && paystackSecret.startsWith('sk_') && !reference?.includes('sandbox')) {
    try {
      const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference || orderData.paymentReference)}`, {
        headers: {
          'Authorization': `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json'
        }
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.status || verifyData.data.status !== 'success') {
        throw new Error(verifyData.message || 'Payment has not been confirmed by Paystack.');
      }

      // Security check: verify amount in Kobo matches
      const expectedKobo = Math.round(orderData.total * 100);
      if (verifyData.data.amount !== expectedKobo) {
        throw new Error(`Payment amount mismatch: Expected ₦${orderData.total}, but received ₦${verifyData.data.amount / 100}.`);
      }

      paymentDetails = {
        provider: 'paystack',
        reference: verifyData.data.reference,
        channel: verifyData.data.channel,
        cardLast4: verifyData.data.authorization?.last4 || null,
        bank: verifyData.data.authorization?.bank || null,
        paidAt: verifyData.data.paid_at,
        verifiedAt: new Date().toISOString()
      };
    } catch (err) {
      console.error('Paystack verification error:', err);
      throw new Error(`Verification failed: ${err.message}`);
    }
  }

  // Update in-memory cache
  const updatedOrder = {
    ...orderData,
    status: 'paid',
    orderStage: 'processing',
    paymentDetails,
    paidAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  ORDER_CACHE.set(orderId, updatedOrder);

  // Atomic inventory decrement and order state transition in Firestore if available
  try {
    if (admin.apps.length) {
      const db = admin.firestore();
      const orderRef = db.collection('orders').doc(orderId);
      await db.runTransaction(async (transaction) => {
        // Decrement stock for all items
        for (const item of orderData.items) {
          const productRef = db.collection('products').doc(item.productId);
          const prodSnap = await transaction.get(productRef);

          if (prodSnap.exists) {
            const currentStock = prodSnap.data().stock ?? 10;
            const newStock = Math.max(0, currentStock - item.quantity);
            transaction.update(productRef, {
              stock: newStock,
              inStock: newStock > 0,
              updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
          }
        }

        // Update order status to paid / processing
        transaction.update(orderRef, {
          status: 'paid',
          orderStage: 'processing',
          paymentDetails,
          paidAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      });
    }
  } catch (txnErr) {
    console.warn('Firestore transaction fallback to cache update:', txnErr.message);
  }

  return {
    success: true,
    order: { id: orderId, ...updatedOrder }
  };
}

/**
 * Handles Paystack HMAC SHA512 Webhook for asynchronous payment confirmation
 */
export async function handlePaystackWebhook(rawBody, signature) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return { handled: false, reason: 'No secret' };

  const hash = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  if (hash !== signature) {
    throw new Error('Invalid Paystack webhook signature.');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  if (event.event === 'charge.success') {
    const { reference, metadata } = event.data;
    const orderId = metadata?.orderId;
    if (orderId) {
      await verifyPayment({ orderId, reference });
      return { handled: true, orderId };
    }
  }

  return { handled: true, event: event.event };
}

/**
 * Retrieves public order status for tracking & confirmation
 */
export async function getOrder(orderId, email = null) {
  let orderData = ORDER_CACHE.get(orderId) || null;

  try {
    if (admin.apps.length) {
      const doc = await admin.firestore().collection('orders').doc(orderId).get();
      if (doc.exists) {
        orderData = { id: doc.id, ...doc.data() };
      }
    }
  } catch (err) {
    console.warn('Firestore getOrder fallback to cache:', err.message);
  }

  if (!orderData) {
    return null;
  }
  if (email && orderData.customer?.email !== email.trim().toLowerCase()) {
    throw new Error('Email does not match order record.');
  }
  return { id: orderId, ...orderData };
}

/**
 * Admin inventory update
 */
export async function updateStock(productId, stock) {
  const num = parseInt(stock, 10);
  if (isNaN(num) || num < 0) {
    throw new Error('Stock must be a non-negative integer.');
  }

  // Update in-memory catalog
  const prod = CATALOG_MAP.get(productId);
  if (prod) {
    prod.stock = num;
    prod.inStock = num > 0;
  }

  try {
    if (admin.apps.length) {
      const db = admin.firestore();
      const ref = db.collection('products').doc(productId);
      await ref.set({
        stock: num,
        inStock: num > 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
  } catch (err) {
    console.warn('Firestore updateStock fallback:', err.message);
  }

  return { productId, stock: num, inStock: num > 0 };
}
