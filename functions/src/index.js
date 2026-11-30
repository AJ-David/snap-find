/**
 * SnapFind — Firebase Cloud Functions Entry Point
 * Exposes secure API endpoints for image analysis, visual embedding, and catalog matching.
 */
import { onRequest } from 'firebase-functions/v2/https';
import express from 'express';
import cors from 'cors';
import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

// Automatically load local .env variables into process.env if running outside Cloud Functions
try {
  const envCandidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../.env'),
    path.resolve(new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), '../../.env')
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const key = trimmed.substring(0, idx).trim();
          const val = trimmed.substring(idx + 1).trim().replace(/^['"]|['"]$/g, '');
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
      break;
    }
  }
} catch (e) {}
import { analyzeImageWithGemini } from './analyze-image.js';
import { generateVisualEmbedding } from './generate-embedding.js';
import { matchProducts } from './match-products.js';
import { interpretWithGemini, mergeFilters, generateFeedbackMessage } from './refine-search.js';
import { suggestAlternatives } from './suggest-alternatives.js';
import {
  createOrder,
  verifyPayment,
  getOrder,
  handlePaystackWebhook,
  updateStock
} from './orders.js';

const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'snapfind-3d3b3';

if (!admin.apps.length) {
  admin.initializeApp({
    projectId
  });
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '12mb' }));

const router = express.Router();

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SnapFind Visual Search API',
    timestamp: new Date().toISOString()
  });
});

/**
 * Endpoint: Analyze Image with Gemini
 * POST /analyze-image
 * Body: { imageBase64: string, mimeType?: string }
 */
router.post('/analyze-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 in request body.' });
    }

    const structuredAttributes = await analyzeImageWithGemini(imageBase64, mimeType);
    res.json({
      success: true,
      attributes: structuredAttributes
    });
  } catch (err) {
    console.error('Error in /analyze-image:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to analyze image with Gemini.'
    });
  }
});

/**
 * Endpoint: Match Products
 * POST /match-products
 * Body: { embedding: number[], detectedAttributes: Object }
 */
router.post('/match-products', async (req, res) => {
  try {
    const { embedding, detectedAttributes } = req.body;
    if (!embedding) {
      return res.status(400).json({ error: 'Missing embedding vector.' });
    }

    // Retrieve catalog from Firestore
    let catalog = [];
    try {
      const snapshot = await admin.firestore().collection('products').get();
      catalog = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (dbErr) {
      console.warn('Firestore products fetch error:', dbErr.message);
    }

    const ranked = matchProducts(embedding, detectedAttributes, catalog);
    res.json({
      success: true,
      count: ranked.length,
      results: ranked
    });
  } catch (err) {
    console.error('Error in /match-products:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to match products.'
    });
  }
});

/**
 * Endpoint: End-to-end Visual Search
 * POST /search-by-image
 * Body: { imageBase64: string, mimeType?: string }
 */
router.post('/search-by-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 payload.' });
    }

    // 1. Image analysis via Gemini
    let attributes = null;
    try {
      attributes = await analyzeImageWithGemini(imageBase64, mimeType);
    } catch (aiErr) {
      console.warn('Gemini analysis error, proceeding with visual-only fallback:', aiErr);
    }

    // 2. Multimodal visual embedding
    const embedding = await generateVisualEmbedding(imageBase64);

    // 3. Query catalog from Firestore
    let catalog = [];
    try {
      const snapshot = await admin.firestore().collection('products').get();
      catalog = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (dbErr) {
      console.warn('Firestore products fetch error:', dbErr.message);
    }

    // 4. Hybrid matching
    const ranked = matchProducts(embedding, attributes, catalog);

    // 5. Record search in searches collection
    let searchId = `srch_${Date.now()}`;
    try {
      const searchRef = admin.firestore().collection('searches').doc();
      searchId = searchRef.id;
      await searchRef.set({
        searchId: searchRef.id,
        detectedAttributes: attributes,
        resultsCount: ranked.length,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    } catch (dbErr) {
      console.warn('Firestore record search error:', dbErr.message);
    }

    res.json({
      success: true,
      searchId,
      detectedAttributes: attributes,
      results: ranked
    });
  } catch (err) {
    console.error('Error in /search-by-image:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Search execution failed.'
    });
  }
});

/**
 * Endpoint: Conversational Search Refinement
 * POST /refine-search
 * Body: { searchId: string, instruction: string, activeFilters?: Object, currentSort?: string, history?: Array }
 */
router.post('/refine-search', async (req, res) => {
  try {
    const { searchId, instruction, activeFilters = {}, currentSort = 'best_match', history = [] } = req.body;
    if (!instruction || typeof instruction !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid instruction in request body.' });
    }

    let searchDocData = null;
    let searchRef = null;
    if (searchId) {
      try {
        searchRef = admin.firestore().collection('searches').doc(searchId);
        const docSnap = await searchRef.get();
        if (docSnap.exists) {
          searchDocData = docSnap.data();
        }
      } catch (dbErr) {
        console.warn('Firestore searchDoc fetch error:', dbErr.message);
      }
    }

    const searchContext = {
      category: activeFilters.category || searchDocData?.detectedAttributes?.category || 'General',
      detectedAttributes: searchDocData?.detectedAttributes || {},
      currentFilters: activeFilters,
      currentSort
    };

    // 1. Interpret instruction
    const interpretation = await interpretWithGemini(instruction, searchContext);

    // 2. Deterministic filter merging
    const updatedFilters = mergeFilters(activeFilters, interpretation);
    const updatedSort = interpretation.sortBy || currentSort;

    // 3. Generate feedback message
    const feedbackMessage = generateFeedbackMessage(interpretation, updatedFilters, updatedSort);

    // 4. Update Firestore search document and subcollection if searchId exists
    if (searchRef) {
      try {
        const now = admin.firestore.FieldValue.serverTimestamp();
        await searchRef.set({
          currentFilters: updatedFilters,
          currentSort: updatedSort,
          lastUpdated: now
        }, { merge: true });

        // Append user message & assistant message to messages subcollection
        await searchRef.collection('messages').add({
          role: 'user',
          content: instruction.trim(),
          createdAt: now
        });
        await searchRef.collection('messages').add({
          role: 'assistant',
          content: feedbackMessage,
          refinement: interpretation,
          createdAt: now
        });
      } catch (dbErr) {
        console.warn('Firestore messages update error:', dbErr.message);
      }
    }

    res.json({
      success: true,
      searchId: searchId || null,
      interpretation,
      updatedFilters,
      updatedSort,
      message: feedbackMessage
    });
  } catch (err) {
    console.error('Error in /refine-search:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to process search refinement.'
    });
  }
});

/**
 * Endpoint: Suggest Alternatives for Empty Search Results
 * POST /suggest-alternatives
 * Body: { searchId?: string, failedFilters: Object, detectedAttributes?: Object, queryEmbedding?: number[] }
 */
router.post('/suggest-alternatives', async (req, res) => {
  try {
    const { searchId, failedFilters = {}, detectedAttributes = null, queryEmbedding = null } = req.body;

    // Query catalog from Firestore
    let catalog = [];
    try {
      const snapshot = await admin.firestore().collection('products').get();
      catalog = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (dbErr) {
      console.warn('Firestore catalog fetch error:', dbErr.message);
    }

    const recommendations = suggestAlternatives({
      catalog,
      failedFilters,
      detectedAttributes,
      queryEmbedding
    });

    res.json({
      success: true,
      searchId: searchId || null,
      ...recommendations
    });
  } catch (err) {
    console.error('Error in /suggest-alternatives:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to suggest alternatives.'
    });
  }
});

/**
 * Endpoint: Create Order & Initialize Paystack Payment
 * POST /create-order
 * Body: { items: Array, customer: Object }
 */
router.post('/create-order', async (req, res) => {
  try {
    const { items, customer } = req.body;
    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;

    const orderResult = await createOrder({ items, customer, origin });
    res.json(orderResult);
  } catch (err) {
    console.error('Error in /create-order:', err);
    const statusCode = err.status || 500;
    res.status(statusCode).json({
      success: false,
      error: err.message || 'Failed to create order.'
    });
  }
});

/**
 * Endpoint: Verify Paystack Payment
 * POST /verify-payment
 * Body: { orderId: string, reference: string }
 */
router.post('/verify-payment', async (req, res) => {
  try {
    const { orderId, reference } = req.body;
    if (!orderId) {
      return res.status(400).json({ error: 'Missing orderId parameter.' });
    }

    const verificationResult = await verifyPayment({ orderId, reference });
    res.json(verificationResult);
  } catch (err) {
    console.error('Error in /verify-payment:', err);
    res.status(400).json({
      success: false,
      error: err.message || 'Failed to verify payment.'
    });
  }
});

/**
 * Endpoint: Retrieve Order Tracking Details
 * GET /order/:orderId
 * Query: email (optional verification)
 */
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { email } = req.query;

    const order = await getOrder(orderId, email);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    res.json({
      success: true,
      order
    });
  } catch (err) {
    console.error('Error in /order/:orderId:', err);
    res.status(400).json({
      success: false,
      error: err.message || 'Failed to retrieve order.'
    });
  }
});

/**
 * Endpoint: Paystack Webhook Handler
 * POST /paystack-webhook
 */
router.post('/paystack-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.body;

    const result = await handlePaystackWebhook(rawBody, signature);
    res.json({ received: true, ...result });
  } catch (err) {
    console.error('Error in /paystack-webhook:', err);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

/**
 * Endpoint: Admin Update Product Stock
 * POST /admin/update-stock
 * Headers: x-admin-key: <ADMIN_SECRET_KEY>
 * Body: { productId: string, stock: number }
 */
router.post('/admin/update-stock', async (req, res) => {
  try {
    const adminKey = req.headers['x-admin-key'];
    const expectedKey = process.env.ADMIN_SECRET_KEY || 'snapfind_admin_secret';

    if (!adminKey || adminKey !== expectedKey) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Invalid admin key.' });
    }

    const { productId, stock } = req.body;
    if (!productId || stock === undefined) {
      return res.status(400).json({ success: false, error: 'Missing productId or stock.' });
    }

    const result = await updateStock(productId, stock);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Error in /admin/update-stock:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to update stock.'
    });
  }
});

// Mount router on both /api prefix and root /
app.use('/api', router);
app.use('/', router);

// Standalone server initialization for Vercel Express service and local development
const PORT = process.env.PORT || 5001;
if (!process.env.FUNCTION_NAME && !process.env.K_SERVICE) {
  app.listen(PORT, () => {
    console.log(`[SnapFind Functions Service] Listening on port ${PORT}`);
  });
}

export default app;
export const api = onRequest({ cors: true, timeoutSeconds: 60, memory: '512MiB' }, app);
