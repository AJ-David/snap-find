import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_CATALOG } from '../js/data/catalog.js';
import { computeProductFeatureVector } from '../js/services/visual-feature-extractor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NEW_SHIRTS = [
  {
    id: 'snap-shirt-001',
    name: 'Classic Oxford Cloth Button-Down Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Timeless white Oxford cloth shirt tailored from heavy combed cotton. Features a classic button-down collar, chest pocket, and single-needle tailoring.',
    price: 36000,
    imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['White'],
    material: '100% Combed Oxford Cotton',
    style: 'Sartorial Minimal',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-002',
    name: 'Vintage Washed Heavyweight Boxy Tee',
    category: 'Fashion',
    productType: 'T-Shirt',
    description: 'Heavyweight 280 GSM cotton crewneck t-shirt with a relaxed boxy cut, ribbed collar, and garment-dyed faded black finish.',
    price: 24500,
    imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Black', 'Charcoal'],
    material: '280 GSM Heavy Cotton',
    style: 'Urban Minimal',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-003',
    name: 'French Linen Camp Collar Resort Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Airy pure French linen shirt with a relaxed open camp collar, pearl buttons, and breathable summer texture in Sky Blue.',
    price: 38000,
    imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Sky Blue', 'White'],
    material: 'Pure French Linen',
    style: 'Casual Chic',
    pattern: 'Textured'
  },
  {
    id: 'snap-shirt-004',
    name: 'Breton Nautical Striped Long-Sleeve Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Authentic heavyweight Breton stripe boatneck long-sleeve top. Knitted in France from carded cotton with crisp navy and white horizontal bands.',
    price: 32000,
    imageUrl: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Navy Blue', 'White'],
    material: 'Interlock Knitted Cotton',
    style: 'Maritime Minimal',
    pattern: 'Striped'
  },
  {
    id: 'snap-shirt-005',
    name: 'Raw Cotton Textured Henley Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Subtly textured slub henley shirt with a 3-button placket, ribbed cuffs, and organic undyed cream cotton finish.',
    price: 28500,
    imageUrl: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Cream', 'Beige'],
    material: 'Organic Slub Cotton',
    style: 'Heritage Casual',
    pattern: 'Textured'
  },
  {
    id: 'snap-shirt-006',
    name: 'Brushed Flannel Plaid Work Overshirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Warm double-brushed cotton flannel overshirt in rich earthy tones. Dual chest pockets, horn buttons, and soft brushed interior.',
    price: 42000,
    imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Earthy Brown', 'Red'],
    material: 'Brushed Cotton Flannel',
    style: 'Urban Rugged',
    pattern: 'Plaid'
  },
  {
    id: 'snap-shirt-007',
    name: 'Mercerized Cotton Ribbed Knit Polo Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Sophisticated knit polo crafted from silky mercerized cotton with a flat-knit collar, seamless placket, and deep charcoal tone.',
    price: 35000,
    imageUrl: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Charcoal', 'Black'],
    material: 'Mercerized Cotton Knit',
    style: 'Modern Sartorial',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-008',
    name: 'Silk-Blend Cuban Collar Vacation Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Fluid drape resort shirt woven from silk and Tencel. Relaxed straight hem, side vents, and a warm champagne champagne tone.',
    price: 45000,
    imageUrl: 'https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Champagne', 'Tan'],
    material: 'Silk & Tencel Blend',
    style: 'Contemporary Resort',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-009',
    name: 'Japanese Selvedge Chambray Utility Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Rugged utility workshirt crafted from 6oz Japanese selvedge chambray. Triple-needle chainstitching, cat-eye buttons, and deep indigo hue.',
    price: 46000,
    imageUrl: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Deep Indigo', 'Navy Blue'],
    material: 'Japanese Selvedge Chambray',
    style: 'Heritage Workwear',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-010',
    name: 'Relaxed Waffle-Knit Long Sleeve Thermal',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Honeycomb thermal knit shirt featuring breathable cotton construction, drop shoulders, and snug ribbed cuffs in Heather Grey.',
    price: 29500,
    imageUrl: 'https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Heather Grey'],
    material: 'Honeycomb Waffle Cotton',
    style: 'Minimalist Lounge',
    pattern: 'Waffle Knit'
  },
  {
    id: 'snap-shirt-011',
    name: 'Fine Wale Corduroy Button-Down Overshirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Soft micro-corduroy shirt tailored for versatile layering. Features tortoise buttons and a warm camel tan velvet-like texture.',
    price: 41000,
    imageUrl: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Tan', 'Warm Brown'],
    material: 'Fine-Wale Cotton Corduroy',
    style: 'Contemporary Classic',
    pattern: 'Ribbed'
  },
  {
    id: 'snap-shirt-012',
    name: 'Botanical Silhouette Camp Collar Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Breezy short-sleeve shirt decorated with subtle monochrome sage green botanical leaves on an off-white background.',
    price: 34000,
    imageUrl: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Sage Green', 'Off-White'],
    material: 'Rayon Viscose',
    style: 'Bohemian Minimal',
    pattern: 'Botanical Print'
  },
  {
    id: 'snap-shirt-013',
    name: 'Essential Supima Cotton Pocket Tee',
    category: 'Fashion',
    productType: 'T-Shirt',
    description: 'Silky extra-long staple Supima cotton crewneck t-shirt with a single welt chest pocket and reinforced neckband in deep Navy Blue.',
    price: 22000,
    imageUrl: 'https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Navy Blue'],
    material: '100% Supima Cotton',
    style: 'Everyday Minimal',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-014',
    name: 'Poplin Spread Collar Formal Dress Shirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Crisp 120s two-ply cotton poplin dress shirt. Semi-spread collar, French front placket, and tailored darts in pristine Sky Blue.',
    price: 39000,
    imageUrl: 'https://images.unsplash.com/photo-1620012253295-c15c429f66bf?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Sky Blue', 'White'],
    material: '120s Two-Ply Poplin Cotton',
    style: 'Formal Sartorial',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-015',
    name: 'Studio Typographic Archival Graphic Tee',
    category: 'Fashion',
    productType: 'T-Shirt',
    description: 'Vintage washed graphic t-shirt featuring subtle architectural typography on front and back. Ribbed collar and drop-shoulder fit.',
    price: 26000,
    imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Off-White', 'Black'],
    material: 'Open-End Carded Cotton',
    style: 'Archival Streetwear',
    pattern: 'Graphic'
  },
  {
    id: 'snap-shirt-016',
    name: 'Forest Green Knitted Cotton Polo',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Retro-inspired short-sleeve knit polo with ribbed collar, hem, and cuffs. Knit from combed breathable cotton in deep Forest Green.',
    price: 33500,
    imageUrl: 'https://images.unsplash.com/photo-1625910513413-4dc975b94ff2?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Forest Green'],
    material: 'Combed Breathable Cotton',
    style: 'Retro Sartorial',
    pattern: 'Knit'
  },
  {
    id: 'snap-shirt-017',
    name: 'Heavyweight Washed Crimson Overshirt',
    category: 'Fashion',
    productType: 'Shirt',
    description: 'Rugged cotton twill utility overshirt washed for a soft broken-in feel. Twin flap pockets and matte metal buttons in Crimson Red.',
    price: 43000,
    imageUrl: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['Red', 'Warm Brown'],
    material: 'Heavy Cotton Twill',
    style: 'Workwear Chic',
    pattern: 'Solid'
  },
  {
    id: 'snap-shirt-018',
    name: 'Minimalist Relaxed Fit Linen Tee',
    category: 'Fashion',
    productType: 'T-Shirt',
    description: 'Lightweight jersey t-shirt blended from fine linen and organic cotton. Naturally breathable with a subtle slub texture in pure White.',
    price: 25000,
    imageUrl: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=600&q=80',
    additionalImages: [],
    colors: ['White', 'Off-White'],
    material: 'Linen & Cotton Jersey',
    style: 'Clean Minimal',
    pattern: 'Solid'
  }
];

// Calculate 16-D normalized feature vectors for each new shirt
const processedShirts = NEW_SHIRTS.map(shirt => ({
  ...shirt,
  embedding: computeProductFeatureVector(shirt)
}));

// Filter out any prior duplicate shirt IDs if re-run
const existingNonDuplicate = INITIAL_CATALOG.filter(p => !p.id.startsWith('snap-shirt-'));
const fullCatalog = [...existingNonDuplicate, ...processedShirts];

const catalogContent = `/**
 * SnapFind — Complete Curated Product Catalog Dataset (${fullCatalog.length} Products)
 * Distributed evenly across categories with rich shirts and apparel selection,
 * realistic Nigerian Naira (₦) prices, rich visual metadata, and unified 16-D normalized embeddings.
 */

export const INITIAL_CATALOG = ${JSON.stringify(fullCatalog, null, 2)};
`;

const outputPath = path.resolve(__dirname, '../js/data/catalog.js');
fs.writeFileSync(outputPath, catalogContent, 'utf-8');
console.log(`Successfully expanded catalog to ${fullCatalog.length} products with ${processedShirts.length} dedicated shirts.`);
