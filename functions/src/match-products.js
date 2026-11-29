/**
 * SnapFind — Backend Hybrid Visual Matching Module
 * Final Score = (Attribute Score × 0.40) + (Visual Similarity Score × 0.60)
 */
import { cosineSimilarity } from './generate-embedding.js';

export function computeAttributeScore(detected, product) {
  if (!detected) return 60;

  let catScore = 30;
  if (detected.category && product.category) {
    if (detected.category.toLowerCase() === product.category.toLowerCase()) {
      catScore = 100;
    } else {
      catScore = 20;
    }
  }

  let colorScore = 40;
  if (Array.isArray(detected.colors) && Array.isArray(product.colors)) {
    const dLower = detected.colors.map(c => c.toLowerCase());
    const pLower = product.colors.map(c => c.toLowerCase());
    const matches = dLower.filter(dc => pLower.some(pc => pc.includes(dc) || dc.includes(pc))).length;
    colorScore = matches > 0 ? Math.min(100, Math.round((matches / dLower.length) * 100)) : 30;
  }

  let styleScore = 50;
  if (detected.style && product.style) {
    if (detected.style.toLowerCase() === product.style.toLowerCase()) styleScore = 100;
    else if (detected.style.toLowerCase().includes(product.style.toLowerCase())) styleScore = 80;
    else styleScore = 40;
  }

  let matScore = 50;
  if (detected.material && product.material) {
    if (detected.material.toLowerCase() === product.material.toLowerCase()) matScore = 100;
    else if (detected.material.toLowerCase().includes(product.material.toLowerCase())) matScore = 80;
    else matScore = 35;
  }

  let patScore = 50;
  if (detected.pattern && product.pattern) {
    if (detected.pattern.toLowerCase() === product.pattern.toLowerCase()) patScore = 100;
    else patScore = 45;
  }

  return Math.round(
    (catScore * 0.30) +
    (colorScore * 0.25) +
    (styleScore * 0.20) +
    (matScore * 0.15) +
    (patScore * 0.10)
  );
}

export function matchProducts(queryEmbedding, detectedAttributes, catalog) {
  return catalog.map(product => {
    // 1. Visual Similarity (Cosine similarity)
    const rawCosine = cosineSimilarity(queryEmbedding, product.embedding);
    const visualScore = Math.min(99, Math.max(30, Math.round(rawCosine * 100)));

    // 2. Attribute Score
    const attributeScore = computeAttributeScore(detectedAttributes, product);

    // 3. Final Combined Score: (Attribute Score × 0.40) + (Visual Similarity Score × 0.60)
    const finalScore = Math.min(
      99,
      Math.max(
        35,
        Math.round((attributeScore * 0.40) + (visualScore * 0.60))
      )
    );

    const matchReasons = [];
    if (attributeScore >= 80) matchReasons.push(`Strong ${product.category} & material match`);
    if (visualScore >= 80) matchReasons.push('High visual contour & palette similarity');
    if (matchReasons.length === 0) matchReasons.push('Visually compatible silhouette');

    return {
      ...product,
      matchScore: finalScore,
      visualScore,
      attributeScore,
      matchExplanation: matchReasons.join(' • ')
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
}
