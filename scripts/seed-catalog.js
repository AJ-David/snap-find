/**
 * SnapFind — Catalog Seeder Script
 * Seeds Cloud Firestore 'products' collection or validates catalog dataset with precomputed embeddings.
 */
import { INITIAL_CATALOG } from '../js/data/catalog.js';

async function seedCatalog() {
  console.log(`[SnapFind Seeder] Preparing ${INITIAL_CATALOG.length} catalog products...`);

  // Verify all products meet schema requirements
  let errors = 0;
  for (const p of INITIAL_CATALOG) {
    if (!p.id || !p.name || !p.category || !p.price || !p.imageUrl) {
      console.error(`Invalid product structure: ${JSON.stringify(p)}`);
      errors++;
    }
    if (typeof p.stock !== 'number' || p.stock < 0) {
      console.error(`Invalid or missing stock quantity for ${p.id}`);
      errors++;
    }
    if (!Array.isArray(p.embedding) || p.embedding.length !== 16) {
      console.error(`Invalid embedding vector for ${p.id}: length is ${p.embedding?.length}`);
      errors++;
    }
  }

  if (errors > 0) {
    console.error(`[SnapFind Seeder] Found ${errors} validation errors. Aborting.`);
    process.exit(1);
  }

  console.log('✓ All catalog products passed schema and embedding vector validation.');
  console.log('Category distribution:');
  const catCounts = {};
  INITIAL_CATALOG.forEach(p => {
    catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  });
  console.table(catCounts);

  // If FIREBASE_SERVICE_ACCOUNT or credentials provided, seed Firestore
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIREBASE_PROJECT_ID) {
    try {
      const { default: admin } = await import('firebase-admin');
      if (!admin.apps.length) admin.initializeApp();
      const db = admin.firestore();
      const batch = db.batch();

      for (const prod of INITIAL_CATALOG) {
        const ref = db.collection('products').doc(prod.id);
        batch.set(ref, {
          ...prod,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      await batch.commit();
      console.log(`✓ Successfully seeded ${INITIAL_CATALOG.length} products to Firestore!`);
    } catch (e) {
      console.warn('[SnapFind Seeder] Firebase Admin not connected, verified local dataset successfully:', e.message);
    }
  } else {
    console.log('✓ Catalog dataset ready for local Vite dev and Firebase deployment.');
  }
}

seedCatalog().catch(console.error);
