/**
 * Script to generate 120 rich, realistic products across all 8 categories
 * with high quality Unsplash product imagery, realistic Nigerian Naira prices,
 * and unified visual feature embeddings mapped to the same vector space as the query image.
 */
import fs from 'fs';
import path from 'path';
import { computeProductFeatureVector } from '../js/services/visual-feature-extractor.js';

const CATEGORIES = [
  {
    name: 'Footwear',
    basePrice: 38000,
    priceRange: 55000,
    items: [
      { name: 'AeroGlide Minimalist White Runner', type: 'Sneakers', style: 'Minimalist', mat: 'Leather & Mesh', pat: 'Solid', colors: ['White', 'Beige'], img: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80' },
      { name: 'Vanguard Vintage Suede Court Sneaker', type: 'Sneakers', style: 'Retro Vintage', mat: 'Suede & Rubber', pat: 'Colorblock', colors: ['Red', 'White'], img: 'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=600&q=80' },
      { name: 'Chelsea Lug-Sole Chelsea Boot', type: 'Boots', style: 'Urban Rugged', mat: 'Full-Grain Leather', pat: 'Solid', colors: ['Black'], img: 'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=600&q=80' },
      { name: 'Solace Perforated Slip-On Loafer', type: 'Loafers', style: 'Classic Formal', mat: 'Calfskin Leather', pat: 'Solid', colors: ['Brown', 'Tan'], img: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=600&q=80' },
      { name: 'Velocity Trail Peak Hiker', type: 'Outdoor Shoes', style: 'Sport Tech', mat: 'Synthetic & Vibram Rubber', pat: 'Contrast Accents', colors: ['Grey', 'Orange'], img: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Strata High-Top Street Canvas Sneaker', type: 'Sneakers', style: 'Streetwear', mat: 'Heavy Canvas & Vulcanized Gum', pat: 'Solid', colors: ['Black', 'White'], img: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=600&q=80' },
      { name: 'Monaco Hand-Stitched Leather Penny Loafer', type: 'Loafers', style: 'Artisanal Elegance', mat: 'Full-Grain Calfskin', pat: 'Burnished Finish', colors: ['Cognac Brown'], img: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=600&q=80' },
      { name: 'Orbit Foam Ultra Cushion Trainer', type: 'Running Shoes', style: 'Modern Athletic', mat: 'Engineered Knit', pat: 'Mélange Wave', colors: ['Slate Grey', 'Cyan'], img: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Highline Desert Suede Chukka Boot', type: 'Boots', style: 'Smart Casual', mat: 'Split Cow Suede', pat: 'Matte Finish', colors: ['Sand', 'Tan'], img: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?auto=format&fit=crop&w=600&q=80' },
      { name: 'Aura Minimalist Leather Slide Sandal', type: 'Sandals', style: 'Resort Minimalist', mat: 'Nappa Leather & Molded Cork', pat: 'Solid', colors: ['Tan', 'Black'], img: 'https://images.unsplash.com/photo-1603808033192-082d6919d3e1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Titan Combat Field Boot', type: 'Boots', style: 'Military Chic', mat: 'Oiled Leather & Ballistic Nylon', pat: 'Textured', colors: ['Olive Green', 'Black'], img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80' },
      { name: 'Nova Zero-Drop Barefoot Trainer', type: 'Sneakers', style: 'Minimalist Bio', mat: 'Recycled Knit', pat: 'Honeycomb Weave', colors: ['Charcoal', 'White'], img: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=600&q=80' },
      { name: 'Oxford Formal Goodyear Welted Shoe', type: 'Dress Shoes', style: 'Bespoke Classic', mat: 'Box Calf Leather', pat: 'High Gloss Cap-Toe', colors: ['Black'], img: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cascade Waterproof Hiking Shoe', type: 'Outdoor Shoes', style: 'Trail Tech', mat: 'Ripstop & Hydrophobic Suede', pat: 'Geometric Overlays', colors: ['Forest Green', 'Black'], img: 'https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=600&q=80' },
      { name: 'Riviera Woven Espadrille Slip-On', type: 'Slip-Ons', style: 'Mediterranean Casual', mat: 'Organic Jute & Linen', pat: 'Braided Sole', colors: ['Cream', 'Navy Blue'], img: 'https://images.unsplash.com/photo-1562183241-b937e95585b6?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Electronics',
    basePrice: 55000,
    priceRange: 220000,
    items: [
      { name: 'Apex PureTone Studio Wireless Headphones', type: 'Headphones', style: 'Modern', mat: 'Metal & Matte Plastic', pat: 'Solid', colors: ['Black', 'Gold'], img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80' },
      { name: 'SoundPod 360 Portable Aluminum Speaker', type: 'Speaker', style: 'Industrial Minimal', mat: 'Anodized Aluminum', pat: 'Perforated Mesh', colors: ['Silver', 'Grey'], img: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=600&q=80' },
      { name: 'Chronos Pro OLED Smart Fitness Tracker', type: 'Smartwatch', style: 'Sport Tech', mat: 'Titanium & Fluoroelastomer', pat: 'Solid', colors: ['Black', 'Charcoal'], img: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Lumina Key 75 Wireless Mechanical Keyboard', type: 'Keyboard', style: 'Clean Desk', mat: 'CNC Aluminum & PBT', pat: 'Key Grid', colors: ['White', 'Pastel Grey'], img: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80' },
      { name: 'Optix 35mm Mirrorless Compact Camera', type: 'Camera', style: 'Vintage Modern', mat: 'Magnesium Alloy', pat: 'Textured Leatherette', colors: ['Silver', 'Black'], img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80' },
      { name: 'AeroTune True Wireless ANC Earbuds', type: 'Earbuds', style: 'Ergonomic Sleek', mat: 'Polycarbonate & Ceramic Glaze', pat: 'Gloss Case', colors: ['White'], img: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80' },
      { name: 'Prism View 4K UHD Studio Monitor', type: 'Display', style: 'Ultra-Narrow Bezel', mat: 'Brushed Aluminum', pat: 'Matte Anti-Glare', colors: ['Space Grey'], img: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80' },
      { name: 'RetroGram Belt-Drive Turntable System', type: 'Audio Player', style: 'Mid-Century Retro', mat: 'Walnut Veneer & Acrylic', pat: 'Wood Grain', colors: ['Warm Brown', 'Black'], img: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=600&q=80' },
      { name: 'CineBeam Pocket Smart Projector', type: 'Projector', style: 'Portable Tech', mat: 'Cast Aluminum', pat: 'Vented Grill', colors: ['Black'], img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80' },
      { name: 'Vortex Precision Gaming Mouse', type: 'Mouse', style: 'Performance Ergonomic', mat: 'PTFE & Textured Polymer', pat: 'Perforated Hex Honeycomb', colors: ['Black'], img: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80' },
      { name: 'HyperCharge 100W GaN Charging Station', type: 'Power Hub', style: 'Compact Minimal', mat: 'Fire-Resistant Matte Polycarbonate', pat: 'Textured Surface', colors: ['White'], img: 'https://images.unsplash.com/photo-1609081219094-ac317a66fbc0?auto=format&fit=crop&w=600&q=80' },
      { name: 'PulseFit Bone Conduction Sports Headphones', type: 'Headphones', style: 'Athletic Open-Ear', mat: 'Titanium Wrap & Silicone', pat: 'Matte Coating', colors: ['Slate Grey'], img: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=600&q=80' },
      { name: 'TerraCast Rugged Wireless Boombox', type: 'Speaker', style: 'All-Terrain Rugged', mat: 'Rubber Armor & Steel Grill', pat: 'Impact Bumpers', colors: ['Olive Green', 'Black'], img: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Nomad Magnetic Stand for Tablets', type: 'Stand', style: 'Architectural Sculptural', mat: 'Aircraft Grade Aluminum', pat: 'Micro-Bead Blasted', colors: ['Silver'], img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80' },
      { name: 'VibeCast USB-C Studio Microphone', type: 'Microphone', style: 'Broadcast Retro', mat: 'Die-Cast Zinc & Steel Mesh', pat: 'Matte Dark Blue', colors: ['Navy Blue', 'Silver'], img: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Fashion',
    basePrice: 24000,
    priceRange: 65000,
    items: [
      { name: 'Atelier Relaxed Linen Overshirt', type: 'Shirt', style: 'Casual Chic', mat: 'Linen', pat: 'Textured', colors: ['Olive Green', 'Earthy Brown'], img: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=80' },
      { name: 'Merino Wool Structured Knit Cardigan', type: 'Sweater', style: 'Minimalist', mat: 'Merino Wool', pat: 'Ribbed Knit', colors: ['Cream', 'Beige'], img: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tailored Single-Breasted Camel Coat', type: 'Coat', style: 'Contemporary Classic', mat: 'Wool & Cashmere', pat: 'Solid', colors: ['Camel', 'Brown'], img: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=600&q=80' },
      { name: 'Heavyweight Loopback French Terry Hoodie', type: 'Hoodie', style: 'Streetwear', mat: 'Organic Cotton', pat: 'Mélange', colors: ['Heather Grey'], img: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Pleated Straight-Leg Linen Trousers', type: 'Pants', style: 'Smart Casual', mat: 'Linen & Tencel', pat: 'Solid', colors: ['Navy Blue'], img: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Raw Selvedge Japanese Denim Jacket', type: 'Jacket', style: 'Workwear Heritage', mat: '14oz Indigo Selvedge Cotton', pat: 'Deep Indigo Twill', colors: ['Deep Indigo'], img: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=600&q=80' },
      { name: 'Silk Charmeuse Bias-Cut Slip Dress', type: 'Dress', style: 'Effortless Glamour', mat: '100% Mulberry Silk', pat: 'Subtle Lustre', colors: ['Champagne', 'Gold'], img: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Minimal Pima Cotton Crewneck Tee', type: 'T-Shirt', style: 'Everyday Essential', mat: 'Long-Staple Pima Cotton', pat: 'Solid Matte', colors: ['White'], img: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80' },
      { name: 'Quilted Thermal Bomber Jacket', type: 'Jacket', style: 'Modern Utility', mat: 'Recycled Ripstop & PrimaLoft', pat: 'Diamond Quilt', colors: ['Black'], img: 'https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&w=600&q=80' },
      { name: 'Seersucker Camp Collar Summer Shirt', type: 'Shirt', style: 'Resort Casual', mat: 'Breathable Seersucker Cotton', pat: 'Fine Pucker Stripe', colors: ['Sky Blue', 'White'], img: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cashmere Ribbed Mockneck Pullover', type: 'Sweater', style: 'Quiet Luxury', mat: 'Grade-A Mongolian Cashmere', pat: 'Fine Gauge Rib', colors: ['Warm Brown'], img: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80' },
      { name: 'Waxed Canvas Field Utility Vest', type: 'Vest', style: 'Heritage Outdoor', mat: 'Waxed Scottish Canvas & Brass', pat: 'Weathered Texture', colors: ['Olive Green'], img: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=600&q=80' },
      { name: 'Structured Double-Breasted Wool Blazer', type: 'Blazer', style: 'Sartorial Tailoring', mat: 'Super 120s Virgin Wool', pat: 'Subtle Herringbone', colors: ['Slate Grey'], img: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tapered Utility Cargo Pants', type: 'Pants', style: 'Urban Tactical', mat: 'Stretch Cotton Twill', pat: 'Solid Twill', colors: ['Tan'], img: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=600&q=80' },
      { name: 'Mohair Brushed Gradient Knit Sweater', type: 'Sweater', style: 'Artistic Contemporary', mat: 'Mohair & Alpaca Wool Blend', pat: 'Ombré Degradé', colors: ['Sunset Orange', 'Red'], img: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Accessories',
    basePrice: 22000,
    priceRange: 80000,
    items: [
      { name: 'Bauhaus Minimalist Steel Mesh Watch', type: 'Watch', style: 'Contemporary', mat: 'Stainless Steel', pat: 'Metallic', colors: ['Silver', 'White'], img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80' },
      { name: 'Vachetta Leather Everyday Tote', type: 'Bag', style: 'Artisanal Luxury', mat: 'Vegetable-Tanned Leather', pat: 'Natural Grain', colors: ['Cognac Brown', 'Tan'], img: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=80' },
      { name: 'Aviator Polarized Titanium Sunglasses', type: 'Eyewear', style: 'Iconic Classic', mat: 'Titanium & Glass', pat: 'Gloss Wire', colors: ['Gold', 'Green'], img: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=600&q=80' },
      { name: 'Minimal Bifold Card Wallet', type: 'Wallet', style: 'Minimalist', mat: 'Full-Grain Leather', pat: 'Smooth Grain', colors: ['Black'], img: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cordura Roll-Top Commuter Backpack', type: 'Backpack', style: 'Urban Commuter', mat: '1000D Ballistic Cordura', pat: 'Water-Repellent Matte', colors: ['Charcoal', 'Black'], img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80' },
      { name: 'Chunky Link Solid Brass Bracelet', type: 'Jewelry', style: 'Bold Modernist', mat: 'Recycled Solid Brass', pat: 'Hand-Polished Satin', colors: ['Gold'], img: 'https://images.unsplash.com/photo-1611591475836-e63b6522c070?auto=format&fit=crop&w=600&q=80' },
      { name: 'Monogram Reversible Leather Belt', type: 'Belt', style: 'Classic Formal', mat: 'Full-Grain Italian Leather & Brass', pat: 'Smooth Grain', colors: ['Black', 'Brown'], img: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tortoiseshell Acetate Square Sunglasses', type: 'Eyewear', style: 'Retro Statement', mat: 'Mazzucchelli Bio-Acetate', pat: 'Tortoiseshell Mottled', colors: ['Amber', 'Brown'], img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80' },
      { name: 'Structured Crossbody Camera Bag', type: 'Bag', style: 'Minimal Utilitarian', mat: 'Waterproof Tarpaulin & Leather', pat: 'Matte Finish', colors: ['Olive Green', 'Black'], img: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80' },
      { name: 'Heritage Chronometer Automatic Watch', type: 'Watch', style: 'Horological Luxury', mat: '316L Steel & Domed Sapphire', pat: 'Sunburst Navy Dial', colors: ['Navy Blue', 'Silver'], img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=600&q=80' },
      { name: 'Pebbled Leather Passport & Travel Sleeve', type: 'Travel Accessory', style: 'Jetsetter Refined', mat: 'Pebble-Grain Leather', pat: 'Pebbled Texture', colors: ['Red', 'Brown'], img: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80' },
      { name: 'Woven Straw Sun Visor Fedora', type: 'Headwear', style: 'Summer Resort', mat: 'Natural Toquilla Straw', pat: 'Tight Hand-Weave', colors: ['Sand', 'Black'], img: 'https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=600&q=80' },
      { name: 'Minimalist Sterling Silver Signet Ring', type: 'Jewelry', style: 'Understated Cool', mat: '925 Solid Sterling Silver', pat: 'Brushed Satin Top', colors: ['Silver'], img: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Silk Twill Patterned Pocket Square', type: 'Accessory', style: 'Dapper Sartorial', mat: '100% Silk Twill', pat: 'Geometric Medallion', colors: ['Teal', 'Gold'], img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80' },
      { name: 'Weekend Canvas & Leather Duffle Bag', type: 'Luggage', style: 'Heritage Voyager', mat: '18oz Heavy Cotton Duck & Leather', pat: 'Solid Canvas', colors: ['Tan', 'Brown'], img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Furniture',
    basePrice: 85000,
    priceRange: 240000,
    items: [
      { name: 'Nordic Solid Oak Lounge Armchair', type: 'Armchair', style: 'Mid-Century Modern', mat: 'Solid Wood & Fabric', pat: 'Woven', colors: ['Oak Wood', 'Charcoal'], img: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=600&q=80' },
      { name: 'Elliptical Marble & Brass Coffee Table', type: 'Table', style: 'Modern Glam', mat: 'Marble & Brass', pat: 'Veined Stone', colors: ['White', 'Gold'], img: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=600&q=80' },
      { name: 'ArchiDome Matte Black Task Floor Lamp', type: 'Lighting', style: 'Minimal Industrial', mat: 'Spun Steel & Marble', pat: 'Matte Powdercoat', colors: ['Black'], img: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80' },
      { name: 'Curved Bouclé Upholstered 3-Seater Sofa', type: 'Sofa', style: 'Sculptural Organic', mat: 'Cream Bouclé & Hardwood', pat: 'Nubby Textured Weave', colors: ['Cream', 'White'], img: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80' },
      { name: 'Geometric Cane & Teak Sideboard Credenza', type: 'Storage', style: 'Japandi Modern', mat: 'Natural Cane & Solid Teak', pat: 'Woven Rattan Lattice', colors: ['Tan', 'Brown'], img: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Fluted Ceramic Pedestal Dining Table', type: 'Table', style: 'Neoclassical Minimal', mat: 'Reinforced Cast Ceramic', pat: 'Vertical Fluting', colors: ['Off-White'], img: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=600&q=80' },
      { name: 'Velvet Ergonomic Executive Desk Chair', type: 'Chair', style: 'Modern Luxe', mat: 'Plush Velvet & Polished Chrome', pat: 'Channel Tufted', colors: ['Green', 'Silver'], img: 'https://images.unsplash.com/photo-1580481077111-576a4df87ecb?auto=format&fit=crop&w=600&q=80' },
      { name: 'Slatted Walnut Floating Media Console', type: 'Cabinet', style: 'Scandinavian Minimal', mat: 'American Walnut Veneer', pat: 'Horizontal Slat Front', colors: ['Walnut'], img: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cast Concrete Hexagonal Outdoor Stool', type: 'Stool', style: 'Brutalist Outdoor', mat: 'Glass-Fiber Reinforced Concrete', pat: 'Porous Stone Texture', colors: ['Grey'], img: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80' },
      { name: 'Ribbed Amber Glass Pendant Chandelier', type: 'Lighting', style: 'Mid-Century Chic', mat: 'Mouth-Blown Glass & Brass', pat: 'Fluted Ribbing', colors: ['Amber', 'Gold'], img: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=600&q=80' },
      { name: 'Minimalist Modular Open Bookshelf', type: 'Shelving', style: 'Bauhaus Modular', mat: 'Powdercoated Steel & Ash Wood', pat: 'Open Grid Architecture', colors: ['White', 'Tan'], img: 'https://images.unsplash.com/photo-1594040226829-7f251ab46d80?auto=format&fit=crop&w=600&q=80' },
      { name: 'Molded Plywood Stacking Dining Chair', type: 'Dining Chair', style: 'Mid-Century Icon', mat: 'Formed Beech Plywood & Steel Legs', pat: 'Smooth Wood Contour', colors: ['Tan', 'Black'], img: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80' },
      { name: 'Travertine Low Plinth Coffee Table', type: 'Table', style: 'Earth Monolith', mat: 'Honed Italian Travertine', pat: 'Natural Porous Veining', colors: ['Beige', 'Sand'], img: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tufted Leather Ottoman Bench', type: 'Bench', style: 'Refined Club', mat: 'Aniline Leather & Oak Frame', pat: 'Deep Button Tufting', colors: ['Warm Brown'], img: 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=600&q=80' },
      { name: 'Architectural Cantilever Lounge Chair', type: 'Chair', style: 'Bauhaus Modern', mat: 'Tubular Steel & Saddle Leather', pat: 'Tension Sling', colors: ['Cognac Brown', 'Silver'], img: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Home and lifestyle',
    basePrice: 15000,
    priceRange: 45000,
    items: [
      { name: 'Wabi-Sabi Hand-Thrown Ceramic Vase', type: 'Vase', style: 'Wabi-Sabi', mat: 'Stoneware Ceramic', pat: 'Speckled Texture', colors: ['Off-White', 'Sand'], img: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cedar & Sandalwood Botanical Scented Candle', type: 'Candle', style: 'Cozy Artisanal', mat: 'Soy Wax & Glass', pat: 'Solid Jar', colors: ['Amber', 'Warm Brown'], img: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=600&q=80' },
      { name: 'Organic Waffle Weave Cotton Throw Blanket', type: 'Blanket', style: 'Relaxed Rustic', mat: 'Organic Cotton', pat: 'Waffle Knit', colors: ['Oatmeal', 'Cream'], img: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Matte Cast Iron Pour-Over Coffee Kettle', type: 'Kitchenware', style: 'Japanese Minimal', mat: 'Cast Iron & Enamel', pat: 'Textured Matte', colors: ['Black'], img: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80' },
      { name: 'Handwoven Seagrass Storage Basket', type: 'Storage', style: 'Boho Coastal', mat: 'Natural Dried Seagrass', pat: 'Chevron Weave', colors: ['Sand', 'White'], img: 'https://images.unsplash.com/photo-1615865417491-9941019fbc00?auto=format&fit=crop&w=600&q=80' },
      { name: 'Smoked Glass Geometric Carafe & Tumbler', type: 'Drinkware', style: 'Nordic Glassware', mat: 'Borosilicate Glass', pat: 'Fluted Translucent', colors: ['Slate Grey'], img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80' },
      { name: 'Marble Arch Bookend Pair', type: 'Decor', style: 'Classical Sculptural', mat: 'Solid Honed Banswara Marble', pat: 'Natural Grey Veining', colors: ['White', 'Grey'], img: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=600&q=80' },
      { name: 'French Double-Wall Glass Coffee Press', type: 'Coffee Maker', style: 'Café Modern', mat: 'Thermal Glass & Walnut Wood', pat: 'Transparent Clear', colors: ['Clear', 'Walnut'], img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=600&q=80' },
      { name: 'Hand-Milled Stoneware Dinner Plate Set', type: 'Dinnerware', style: 'Artisanal Table', mat: 'Glazed Terracotta', pat: 'Raw Rim Edge', colors: ['Charcoal'], img: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80' },
      { name: 'Linen Hemstitch Table Runner', type: 'Table Linen', style: 'Rustic Refined', mat: '100% Washed European Flax', pat: 'Open Ladder Stitch', colors: ['Oatmeal'], img: 'https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Modern Minimalist Brass Incense Burner', type: 'Aromatherapy', style: 'Zen Minimal', mat: 'Solid Machined Brass', pat: 'Circular Dish', colors: ['Brass'], img: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=600&q=80' },
      { name: 'Handcrafted Olive Wood Cutting Board', type: 'Kitchenware', style: 'Artisanal Kitchen', mat: 'Solid Wild Olive Wood', pat: 'Intense Organic Grain', colors: ['Warm Brown'], img: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=600&q=80' },
      { name: 'Terracotta Cylinder Plant Pot with Saucer', type: 'Planter', style: 'Botanical Earthy', mat: 'Porous Italian Terracotta', pat: 'Natural Unglazed Clay', colors: ['Brown', 'Orange'], img: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=600&q=80' },
      { name: 'Ultrasonic Ceramic Mist Oil Diffuser', type: 'Diffuser', style: 'Spa Wellness', mat: 'Matte Porcelain & BPA-Free Tank', pat: 'Clean Monolith Dome', colors: ['White'], img: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tufted Abstract Geometric Throw Pillow', type: 'Textiles', style: 'Modern Art Cushion', mat: 'Wool & Unbleached Linen', pat: 'High-Low Tufted Loop', colors: ['Gold', 'Charcoal', 'Cream'], img: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Beauty products',
    basePrice: 18000,
    priceRange: 42000,
    items: [
      { name: 'LumiGlow Niacinamide & HA Radiance Serum', type: 'Serum', style: 'Clean Beauty', mat: 'Glass Dropper Bottle', pat: 'Minimalist Label', colors: ['Amber', 'White'], img: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80' },
      { name: 'Maison Santal Eau de Parfum 50ml', type: 'Fragrance', style: 'Niche Luxury', mat: 'Heavy Glass & Bakelite Cap', pat: 'Crystalline', colors: ['Clear', 'Black', 'Gold'], img: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80' },
      { name: 'Botanical Ceramide Moisture Cream', type: 'Moisturizer', style: 'Clean Clinical', mat: 'Frosted Glass', pat: 'Solid Pastel', colors: ['Soft Pink', 'Frosted White'], img: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80' },
      { name: 'Bakuchiol Retinol-Alternative Night Elixir', type: 'Facial Oil', style: 'Active Botanical', mat: 'Violet UV-Protective Glass', pat: 'Pipette Dispenser', colors: ['Emerald Green', 'Gold'], img: 'https://images.unsplash.com/photo-1608248597359-0027f61b0c03?auto=format&fit=crop&w=600&q=80' },
      { name: 'Mineral Sun Silk SPF 50 Invisible Shield', type: 'Sunscreen', style: 'Dermatological', mat: 'Airless Pump Bottle', pat: 'Silky Sheer Lotion', colors: ['White'], img: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80' },
      { name: 'Clarifying Matcha & Bentonite Clay Mask', type: 'Clay Mask', style: 'Detox Ritual', mat: 'Wide-Mouth Amber Pot', pat: 'Dense Earthy Paste', colors: ['Sage Green', 'Amber'], img: 'https://images.unsplash.com/photo-1567928815116-f91977dd7aff?auto=format&fit=crop&w=600&q=80' },
      { name: 'Velvet Matte Lip Suede Hydrating Tint', type: 'Lipstick', style: 'Modern Parisian', mat: 'Heavy Weight Magnetic Bullet', pat: 'Soft-Blur Powder', colors: ['Red', 'Tan'], img: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80' },
      { name: 'Rosewater & Prebiotic Balancing Facial Mist', type: 'Toner', style: 'Hydrating Tonic', mat: 'Recycled Aluminum Atomizer', pat: 'Fine Micro-Vapor', colors: ['Soft Pink'], img: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cold-Pressed Marula Nutrient Body Butter', type: 'Body Care', style: 'Intensive Nourishing', mat: 'Brushed Aluminum Tin', pat: 'Whipped Rich Balm', colors: ['Cream'], img: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Bespoke Oud & Smoked Tobacco Cologne', type: 'Fragrance', style: 'Dark Sophisticated', mat: 'Smoky Black Crystal Flacon', pat: 'Matte Gunmetal Plaque', colors: ['Black'], img: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=600&q=80' },
      { name: 'Enzyme Peeling Gentle Exfoliating Jelly', type: 'Exfoliant', style: 'Enzymatic Glow', mat: 'Glass Pump Flacon', pat: 'Suspended Gold Particles', colors: ['Amber', 'Clear'], img: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Scalp Detox Rosemary & Peppermint Oil', type: 'Hair Care', style: 'Holistic Trichology', mat: 'Medicinal Dropper Phial', pat: 'Clear Viscous Oil', colors: ['Sage Green'], img: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80' },
      { name: 'Kojic Acid & Vitamin C Brightening Cleanser', type: 'Cleanser', style: 'Active Cleanse', mat: 'Frosted Squeeze Tube', pat: 'Micro-Foam Gel', colors: ['Orange'], img: 'https://images.unsplash.com/photo-1556228722-d0b71f98501e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Jade Crystal Facial Gua Sha Sculpting Tool', type: 'Beauty Tool', style: 'Ancient Lymphatic', mat: 'Natural Xiuyan Nephrite Jade', pat: 'Hand-Carved Polish', colors: ['Green'], img: 'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=600&q=80' },
      { name: 'Hydra-Plump Caffeine Eye Contour Gel', type: 'Eye Cream', style: 'Fatigue Recovery', mat: 'Cooling Ceramic Applicator Tube', pat: 'Featherlight Gel Cream', colors: ['White'], img: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    name: 'Other consumer products',
    basePrice: 12000,
    priceRange: 32000,
    items: [
      { name: 'HydroPro Vacuum Insulated Flask 750ml', type: 'Water Bottle', style: 'Minimal Outdoor', mat: '18/8 Stainless Steel', pat: 'Powdercoat', colors: ['Black'], img: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80' },
      { name: 'Aerolite Travel Packing Cubes (Set of 4)', type: 'Organizer', style: 'Functional Tech', mat: 'Ripstop Nylon', pat: 'Grid Ripstop', colors: ['Slate Grey', 'Teal'], img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80' },
      { name: 'Natural Cork Grip Non-Slip Yoga Mat', type: 'Fitness', style: 'Eco Performance', mat: 'Organic Cork & Natural Rubber', pat: 'Alignment Laser Etch', colors: ['Tan', 'Black'], img: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Ceramic Lined Travel Tumbler with Splash Lid', type: 'Travel Mug', style: 'Everyday Commuter', mat: 'Steel with Internal Ceramic Glaze', pat: 'Textured Grip', colors: ['White'], img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80' },
      { name: 'Precision Barista Digital Coffee Scale', type: 'Barista Tool', style: 'Minimalist Scale', mat: 'Tempered Glass & Silicone Pad', pat: 'Hidden LED Display', colors: ['Black'], img: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80' },
      { name: 'Magnetic Leather Cable & Tech Taco Organizer', type: 'Cable Management', style: 'Executive EDC', mat: 'Full-Grain Leather', pat: 'Hand-Stitched Edge', colors: ['Warm Brown'], img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80' },
      { name: 'Titanium Camping Spork & Carabiner Set', type: 'Outdoor Cutlery', style: 'Ultralight Hiking', mat: 'Grade 1 Pure Titanium', pat: 'Sandblasted Finish', colors: ['Silver'], img: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80' },
      { name: 'Recycled Felt Laptop Sleeve & Document Folio', type: 'Tech Sleeve', style: 'Nordic Office', mat: 'Dense Recycled RPET Felt', pat: 'Leather Snap Closure', colors: ['Charcoal'], img: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cast Brass Heavyweight Desk Pen with Stand', type: 'Stationery', style: 'Timeless Desktop', mat: 'Solid Machined Brass', pat: 'Weight Balance Cylinder', colors: ['Brass'], img: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=600&q=80' },
      { name: 'Hardbound Lay-Flat Dotted Grid Notebook', type: 'Stationery', style: 'Bullet Journal Minimal', mat: '120 GSM Acid-Free Cream Paper', pat: 'Cloth-Bound Spine', colors: ['Sage Green', 'Gold'], img: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80' },
      { name: 'Insulated Dual-Compartment Bento Lunch Box', type: 'Kitchen Storage', style: 'Modern Lunchware', mat: 'Stainless Steel & Bamboo Lid', pat: 'Silicone Leakproof Seal', colors: ['White', 'Tan'], img: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=600&q=80' },
      { name: 'Aromatherapy Hand Sanitizer Fine Mist Spray', type: 'Personal Care', style: 'Pocket Cleanse', mat: 'Slimline Glass Pocket Spritz', pat: 'Lavandin & Aloe Infusion', colors: ['Clear'], img: 'https://images.unsplash.com/photo-1584744982491-665216d95f8b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Modular Travel Pill & Vitamin Organizer', type: 'Health Organizer', style: 'Daily Wellness', mat: 'BPA-Free Food Grade Tritan', pat: 'Magnetic Compartments', colors: ['White', 'Grey'], img: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80' },
      { name: 'Aerodynamic Compact Windproof Travel Umbrella', type: 'Umbrella', style: 'Storm Proof', mat: 'Fiberglass Ribs & 210T Pongee', pat: 'Teflon Water-Beading', colors: ['Navy Blue'], img: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=600&q=80' },
      { name: 'High-Density Foam Trigger-Point Massage Roller', type: 'Recovery', style: 'Athletic Rehab', mat: 'EVA Eco Foam with Solid Core', pat: 'Grid Finger Texture', colors: ['Black'], img: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&q=80' }
    ]
  }
];

let counter = 1;
const catalog = [];

for (const cat of CATEGORIES) {
  for (const item of cat.items) {
    const id = `snap-${cat.name.substring(0, 4).toLowerCase()}-${String(counter).padStart(3, '0')}`;
    const price = Math.round((cat.basePrice + (counter * 1375) % cat.priceRange) / 500) * 500;
    
    // Compute real 16-D visual feature embedding
    const embedding = computeProductFeatureVector({
      category: cat.name,
      colors: item.colors,
      material: item.mat,
      style: item.style,
      pattern: item.pat
    });

    catalog.push({
      id,
      name: item.name,
      category: cat.name,
      productType: item.type,
      description: `${item.name} offers premium craftsmanship, featuring ${item.mat} and a ${item.style.toLowerCase()} design in ${item.colors.join(' and ')}.`,
      price,
      imageUrl: item.img,
      additionalImages: [],
      colors: item.colors,
      material: item.mat,
      style: item.style,
      pattern: item.pat,
      embedding
    });
    counter++;
  }
}

const content = `/**
 * SnapFind — Complete Curated Product Catalog Dataset (120 Products)
 * Distributed evenly across all 8 required categories with realistic Nigerian Naira (₦) prices,
 * rich visual metadata, and unified 16-D normalized visual feature embeddings.
 */

export const INITIAL_CATALOG = ${JSON.stringify(catalog, null, 2)};
`;

fs.writeFileSync(path.resolve('js/data/catalog.js'), content, 'utf-8');
console.log(`Generated ${catalog.length} products across ${CATEGORIES.length} categories with unified feature embeddings into js/data/catalog.js!`);
