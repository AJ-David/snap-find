/**
 * SnapFind — Firebase Cloud Functions Entry Point
 * Exposes secure API endpoints for image analysis, visual embedding, and catalog matching.
 */
import { onRequest } from 'firebase-functions/v2/https';
import express from 'express';
import cors from 'cors';
import admin from 'firebase-admin';
import { analyzeImageWithGemini } from './analyze-image.js';
import { generateVisualEmbedding } from './generate-embedding.js';
import { matchProducts } from './match-products.js';
import { interpretWithGemini, mergeFilters, generateFeedbackMessage } from './refine-search.js';
import { suggestAlternatives } from './suggest-alternatives.js';

if (!admin.apps.length) {
  admin.initializeApp();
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
