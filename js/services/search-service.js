/**
 * SnapFind — Upgraded Hybrid Visual Matching Engine
 * Implements Section 9 specification with unified visual vector space and deep attribute alignment:
 * Final Score = (Attribute Score × 0.40) + (Visual Similarity Score × 0.60)
 */
import { extractImageVisualFeatures } from './visual-feature-extractor.js';
import { geminiService } from './gemini-service.js';

export class HybridMatchingEngine {
  constructor(weights = {
    category: 0.30,
    color: 0.25,
    style: 0.20,
    material: 0.15,
    pattern: 0.10,
    attributeRatio: 0.40,
    visualRatio: 0.60
  }) {
    this.weights = weights;
  }

  /**
   * Computes cosine similarity between two numeric vectors
   * @param {number[]} vecA
   * @param {number[]} vecB
   * @returns {number} Score from 0.0 to 1.0
   */
  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0.5;

    const len = Math.min(vecA.length, vecB.length);
    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < len; i++) {
      const a = Number(vecA[i]) || 0;
      const b = Number(vecB[i]) || 0;
      dot += a * b;
      normA += a * a;
      normB += b * b;
    }

    if (normA === 0 || normB === 0) return 0.5;
    const similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
    return Math.max(0, Math.min(1, similarity));
  }

  /**
   * Compares detected attributes with a catalog product
   * Category: 30%, Color: 25%, Style: 20%, Material: 15%, Pattern: 10%
   * @param {Object} detected
   * @param {Object} product
   * @returns {{ score: number, breakdown: Object }}
   */
  computeAttributeScore(detected, product) {
    if (!detected) {
      return {
        score: 65,
        breakdown: { category: 65, color: 65, style: 65, material: 65, pattern: 65 }
      };
    }

    // 1. Category Score (30%)
    let catScore = 0;
    if (detected.category && product.category) {
      const dCat = detected.category.toLowerCase().trim();
      const pCat = product.category.toLowerCase().trim();
      if (dCat === pCat) {
        catScore = 100;
      } else if (
        (dCat.includes('footwear') && pCat.includes('footwear')) ||
        (dCat.includes('fashion') && pCat.includes('fashion')) ||
        (dCat.includes('electronics') && pCat.includes('electronics')) ||
        (dCat.includes('furniture') && pCat.includes('furniture')) ||
        (dCat.includes('beauty') && pCat.includes('beauty'))
      ) {
        catScore = 95;
      } else if (
        (dCat.includes('shoe') && pCat.includes('footwear')) ||
        (dCat.includes('clothing') && pCat.includes('fashion')) ||
        (dCat.includes('apparel') && pCat.includes('fashion')) ||
        (dCat.includes('accessory') && pCat.includes('accessories'))
      ) {
        catScore = 90;
      } else {
        catScore = 15; // Category mismatch penalty
      }
    } else {
      catScore = 50;
    }

    // 2. Color Score (25%)
    let colorScore = 30;
    const detectedColors = Array.isArray(detected.colors) ? detected.colors : [];
    const productColors = Array.isArray(product.colors) ? product.colors : [];

    if (detectedColors.length > 0 && productColors.length > 0) {
      let matches = 0;
      for (const dc of detectedColors) {
        const dStr = dc.toLowerCase().trim();
        for (const pc of productColors) {
          const pStr = pc.toLowerCase().trim();
          if (dStr === pStr || dStr.includes(pStr) || pStr.includes(dStr)) {
            matches += 1.0;
            break;
          } else if (
            (dStr.includes('white') && pStr.includes('beige')) ||
            (dStr.includes('black') && pStr.includes('charcoal')) ||
            (dStr.includes('brown') && pStr.includes('tan')) ||
            (dStr.includes('grey') && pStr.includes('silver')) ||
            (dStr.includes('gold') && pStr.includes('brass'))
          ) {
            matches += 0.75;
            break;
          }
        }
      }
      colorScore = Math.min(100, Math.round((matches / Math.max(detectedColors.length, 1)) * 100));
      if (colorScore === 0) colorScore = 25;
    } else {
      colorScore = 50;
    }

    // 3. Style Score (20%)
    let styleScore = 45;
    if (detected.style && product.style) {
      const dStyle = detected.style.toLowerCase().trim();
      const pStyle = product.style.toLowerCase().trim();
      if (dStyle === pStyle) {
        styleScore = 100;
      } else if (dStyle.split(' ').some(w => pStyle.includes(w) && w.length > 3)) {
        styleScore = 85;
      } else if (
        (dStyle.includes('minimal') && pStyle.includes('clean')) ||
        (dStyle.includes('retro') && pStyle.includes('vintage')) ||
        (dStyle.includes('sport') && pStyle.includes('athletic'))
      ) {
        styleScore = 80;
      } else {
        styleScore = 35;
      }
    }

    // 4. Material Score (15%)
    let matScore = 40;
    if (detected.material && product.material) {
      const dMat = detected.material.toLowerCase().trim();
      const pMat = product.material.toLowerCase().trim();
      if (dMat === pMat) {
        matScore = 100;
      } else if (dMat.split(' ').some(w => pMat.includes(w) && w.length > 3)) {
        matScore = 85;
      } else if (
        (dMat.includes('leather') && pMat.includes('suede')) ||
        (dMat.includes('cotton') && pMat.includes('linen')) ||
        (dMat.includes('metal') && pMat.includes('aluminum')) ||
        (dMat.includes('wood') && pMat.includes('oak')) ||
        (dMat.includes('glass') && pMat.includes('ceramic'))
      ) {
        matScore = 75;
      } else {
        matScore = 30;
      }
    }

    // 5. Pattern Score (10%)
    let patScore = 50;
    if (detected.pattern && product.pattern) {
      const dPat = detected.pattern.toLowerCase().trim();
      const pPat = product.pattern.toLowerCase().trim();
      if (dPat === pPat) {
        patScore = 100;
      } else if (dPat.includes(pPat) || pPat.includes(dPat)) {
        patScore = 80;
      } else {
        patScore = 45;
      }
    }

    const totalWeighted =
      (catScore * this.weights.category) +
      (colorScore * this.weights.color) +
      (styleScore * this.weights.style) +
      (matScore * this.weights.material) +
      (patScore * this.weights.pattern);

    return {
      score: Math.min(100, Math.max(0, Math.round(totalWeighted))),
      breakdown: {
        category: catScore,
        color: colorScore,
        style: styleScore,
        material: matScore,
        pattern: patScore
      }
    };
  }

  /**
   * Generates a clear, informative explanation reason
   */
  generateMatchExplanation(breakdown, visualScore, product, detected) {
    const reasons = [];

    if (breakdown.category >= 85) {
      reasons.push(`Exact ${product.category} category match`);
    }
    if (breakdown.color >= 75 && product.colors?.length) {
      reasons.push(`Complementary ${product.colors.join(' & ')} palette`);
    }
    if (visualScore >= 80) {
      reasons.push('High visual contour & silhouette similarity');
    } else if (breakdown.style >= 75) {
      reasons.push(`Matching ${product.style} aesthetic`);
    } else if (breakdown.material >= 75) {
      reasons.push(`Similar ${product.material} texture`);
    }

    if (reasons.length === 0) {
      return `Visually compatible with your uploaded image.`;
    }

    return reasons.slice(0, 2).join(' • ');
  }

  /**
   * Ranks catalog products against search query
   */
  rankProducts({ queryEmbedding, detectedAttributes, catalog }) {
    if (!catalog || !Array.isArray(catalog)) return [];

    return catalog.map(product => {
      // 1. Visual Similarity Score (0..100)
      const rawCosine = this.cosineSimilarity(queryEmbedding, product.embedding);
      // Map cosine (0.35..1.0) into intuitive 35..99 score
      const visualScore = Math.min(99, Math.max(30, Math.round(rawCosine * 100)));

      // 2. Attribute Score (0..100)
      const { score: attributeScore, breakdown: attributeBreakdown } =
        this.computeAttributeScore(detectedAttributes, product);

      // 3. Final Combined Score: (Attribute Score × 0.40) + (Visual Similarity Score × 0.60)
      let finalScore = Math.round(
        (attributeScore * this.weights.attributeRatio) +
        (visualScore * this.weights.visualRatio)
      );

      // Category divergence protection: if detected category is known and product is in completely different domain
      if (detectedAttributes?.category && attributeBreakdown.category < 25) {
        finalScore = Math.min(finalScore, 48); // cap cross-category items so same-category items dominate
      }

      finalScore = Math.min(99, Math.max(25, finalScore));

      const matchExplanation = this.generateMatchExplanation(
        attributeBreakdown,
        visualScore,
        product,
        detectedAttributes
      );

      return {
        ...product,
        matchScore: finalScore,
        visualScore,
        attributeScore,
        matchBreakdown: {
          overall: finalScore,
          visualSimilarity: visualScore,
          attributeMatch: attributeScore,
          ...attributeBreakdown
        },
        matchExplanation
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
  }
}

export const hybridMatcher = new HybridMatchingEngine();

/**
 * Extracts a standardized 16-D visual feature embedding from an image dataUrl
 * @param {string} dataUrl
 * @returns {Promise<number[]>}
 */
export async function extractClientVisualEmbedding(dataUrl) {
  return await extractImageVisualFeatures(dataUrl);
}
