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

if (!admin.apps.length) {
  admin.initializeApp();
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '12mb' }));

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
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
app.post('/analyze-image', async (req, res) => {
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
app.post('/match-products', async (req, res) => {
  try {
    const { embedding, detectedAttributes } = req.body;
    if (!embedding) {
      return res.status(400).json({ error: 'Missing embedding vector.' });
    }

    // Retrieve catalog from Firestore
    const snapshot = await admin.firestore().collection('products').get();
    const catalog = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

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
app.post('/search-by-image', async (req, res) => {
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
    const snapshot = await admin.firestore().collection('products').get();
    const catalog = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // 4. Hybrid matching
    const ranked = matchProducts(embedding, attributes, catalog);

    // 5. Record search in searches collection
    const searchRef = admin.firestore().collection('searches').doc();
    await searchRef.set({
      searchId: searchRef.id,
      detectedAttributes: attributes,
      resultsCount: ranked.length,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({
      success: true,
      searchId: searchRef.id,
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

export const api = onRequest({ cors: true, timeoutSeconds: 60, memory: '512MiB' }, app);
