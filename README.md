# SnapFind — Find anything. Just snap it.

> An AI-powered visual product discovery platform built with Vanilla JavaScript, Vite, Google Gemini AI, and Firebase.

![SnapFind Visual Search](https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=80)

---

## 1. Product Overview

**SnapFind** is a modern visual product search platform that empowers online shoppers to search using photographs rather than keywords.

### Core Value Proposition
Instead of struggling to describe an unfamiliar cut of clothing, unique furniture silhouette, or sleek gadget with words, users can simply **snap a photo** or **drag and drop an image**. SnapFind analyzes the photograph using **Google Gemini**, extracts its visual characteristics, computes multimodal embeddings, and finds visually and stylistically comparable products across an extensive catalog.

### Supported Product Categories
- **Fashion** (Blazers, hoodies, linen overshirts, coats, trousers)
- **Footwear** (Sneakers, boots, loafers, trail runners, sandals)
- **Electronics** (Headphones, smartwatches, mechanical keyboards, cameras, speakers)
- **Accessories** (Minimalist watches, leather bags, sunglasses, wallets, backpacks)
- **Furniture** (Lounge chairs, marble tables, architectural floor lamps, credenzas)
- **Home and lifestyle** (Ceramic vases, scented candles, throw blankets, kitchenware)
- **Beauty products** (Skincare serums, perfumes, moisture creams, toners)
- **Other consumer products** (Insulated water flasks, organizers, yoga mats, notebooks)

All prices are represented in **Nigerian Naira (₦)**.

---

## 2. Technology Stack

- **Frontend**: Plain HTML5, CSS3, Vanilla JavaScript (ES6+ Modules), Vite development tooling, Lucide icons.
- **Design System**: Modern Tech Minimalism. Clean whitespace, `#2563EB` primary accent, `#111827` typography hierarchy, Inter font family.
- **AI & Computer Vision**: Google Gemini API for structured multimodal image understanding (`gemini-1.5-flash`), paired with multimodal feature vector embeddings for visual similarity.
- **Backend & Serverless**: Firebase Cloud Functions (`functions/`), Node.js.
- **Database & Storage**: Cloud Firestore (`products/`, `searches/`), Firebase Storage, and static hosting via Firebase Hosting.
- **Strict Architecture**: **Zero frontend frameworks** (No React, Vue, Angular, TypeScript, or Tailwind CSS).

---

## 3. Hybrid Visual Matching Engine

SnapFind implements a two-stage hybrid matching algorithm combining semantic attributes and multimodal visual embeddings:

### A. Attribute Matching Score
$$Score_{attr} = (w_{cat} \cdot S_{cat}) + (w_{col} \cdot S_{col}) + (w_{sty} \cdot S_{sty}) + (w_{mat} \cdot S_{mat}) + (w_{pat} \cdot S_{pat})$$

- **Category**: 30%
- **Color Overlap**: 25%
- **Style Compatibility**: 20%
- **Material Texture**: 15%
- **Pattern Match**: 10%

Normalized from 0 to 100.

### B. Visual Similarity Score
Vector cosine similarity between the query embedding ($\vec{q}$) and the precomputed catalog item embedding ($\vec{p}$):
$$Similarity_{visual} = \frac{\vec{q} \cdot \vec{p}}{\|\vec{q}\| \|\vec{p}\|}$$

Scaled to an intuitive 0–100 percentage.

### C. Final Composite Match Score
$$\mathbf{Final\ Score} = (\mathbf{Attribute\ Score} \times 0.40) + (\mathbf{Visual\ Similarity\ Score} \times 0.60)$$

Products are sorted by final score in descending order, with human-readable explanations detailing why each item matched (e.g., *"Complementary White & Beige palette • Matching Footwear category"*).

---

## 4. Application Pages & Components

### Page 1: Visual Search Homepage (`index.html`)
- **Hero Section**: Prominent, search-first layout with high-impact typography.
- **Upload Zone**: Drag-and-drop box with file validation (JPG, PNG, WEBP $\le$ 10MB).
- **Camera Capture Modal**: Live device webcam viewfinder and snapshot shutter.
- **Image Preview**: Replace, remove, or trigger visual search.
- **Inspiration Gallery**: 1-click discovery using curated sample products.
- **How It Works**: 3-step visual explanation.

### Page 2: Search Results & Discovery (`results.html`)
- **Search Reference**: Uploaded image thumbnail with detected AI attribute badges.
- **Multi-Facet Filter Sidebar**: Dynamic filtering by Category, Price range slider (up to ₦600k+), Color swatches, Material, and Minimum Match Score slider (0%–95%).
- **Mobile Filter Drawer**: Responsive touch-friendly slide-out filter modal.
- **Sorting**: Best Match, Price: Low to High, Price: High to Low.
- **Dynamic Grid**: Clickable product cards, match percentage badges, quick add-to-bag button, loading skeletons, and empty states.

### Page 3: Product Detail Page (`product.html`)
- **Media Gallery**: High-resolution image with interactive thumbnail gallery switcher.
- **Product Metadata**: Title, category breadcrumb, description, Nigerian Naira price.
- **"Why This Matches" Breakdown**: Deep visual similarity breakdown across Color Palette, Silhouette/Shape, Surface Material, and Texture.
- **Attribute Specifications Table**: Structured technical details.
- **Purchase Actions**: "Add to Bag" and "Buy Now" (opens mock checkout modal).
- **Visually Related Products**: Additional related items with visual match badges.

### Slide-Out Cart Drawer (`js/components/cart-drawer.js`)
- Reusable drawer across all pages.
- Add / remove products, increment / decrement quantity.
- Live subtotal calculation in Nigerian Naira (₦).
- Persistent state via `localStorage`.
- Realistic mock checkout dialog with address confirmation and celebratory order completion toast.

---

## 5. Directory Structure

```
snapfind/
├── index.html                   # Homepage (Search-First)
├── results.html                 # Search Results & Filter Interface
├── product.html                 # Product Details & "Why this matches"
├── vite.config.js               # Multi-page Vite configuration
├── package.json                 # Project dependencies & scripts
├── firebase.json                # Firebase Hosting, Functions, Firestore config
├── firestore.rules              # Firestore security access rules
├── storage.rules                # Storage MIME & 10MB quota rules
├── .env.example                 # Environment variables template
│
├── css/
│   ├── global.css               # Design system tokens, Inter font, resets
│   ├── navbar.css               # Sticky header, badges, mobile menu
│   ├── home.css                 # Hero, inspiration grid, how it works, footer
│   ├── upload.css               # Drag-and-drop, preview, camera styles
│   ├── results.css              # Results layout, summary banner, AI badges
│   ├── product.css              # Gallery, specs table, "Why this matches"
│   ├── components.css           # Product card, match badge, toast, modal, skeleton
│   ├── cart.css                 # Slide-out cart drawer, item row, checkout
│   └── responsive.css           # Mobile touch & tablet breakpoints
│
├── js/
│   ├── config/
│   │   └── firebase.js          # Firebase SDK client config
│   ├── components/
│   │   ├── navbar.js            # Reactive navbar & badge counter
│   │   ├── footer.js            # Minimalist brand footer
│   │   ├── upload-zone.js       # Drag & drop file handler
│   │   ├── image-preview.js     # Image preview and search trigger
│   │   ├── camera-modal.js      # Webcam stream & snapshot capture
│   │   ├── product-card.js      # Product card template & quick-add
│   │   ├── product-grid.js      # Product collection renderer
│   │   ├── match-badge.js       # Color-tiered match percentage badge
│   │   ├── filter-panel.js      # Sidebar & mobile filter drawer
│   │   ├── cart-drawer.js       # Slide-out shopping bag & mock checkout
│   │   ├── toast.js             # Accessible toast notifications
│   │   └── skeleton.js          # Loading shimmer skeletons
│   ├── services/
│   │   ├── image-service.js     # Image compression, camera streaming
│   │   ├── search-service.js    # Hybrid matching engine & visual vectors
│   │   ├── product-service.js   # Catalog retrieval & related products
│   │   └── cart-service.js      # Shopping cart store & event emitter
│   ├── pages/
│   │   ├── home.js              # Homepage controller & inspiration samples
│   │   ├── results.js           # Results controller, sorting & filtering
│   │   └── product.js           # Product detail page controller
│   ├── utils/
│   │   ├── formatters.js        # ₦ Currency and % formatters
│   │   ├── validation.js        # File type & 10MB size validation
│   │   └── storage.js           # Resilient localStorage & sessionStorage
│   └── data/
│       └── catalog.js           # 120 curated realistic products with embeddings
│
├── functions/                   # Firebase Cloud Functions (Backend)
│   ├── package.json
│   └── src/
│       ├── index.js             # API entry points (analyze, match, search)
│       ├── analyze-image.js     # Gemini multimodal structured JSON analysis
│       ├── generate-embedding.js# Multimodal vector embedding generator
│       └── match-products.js    # Hybrid scoring algorithm
│
├── scripts/
│   ├── generate-full-catalog.js # Generates 120-item realistic catalog
│   └── seed-catalog.js          # Validates & seeds Firestore catalog
│
└── tests/
    └── test-suite.js            # Automated verification test suite
```

---

## 6. Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or pnpm

### Installation
```bash
# Clone or navigate to the repository
cd snapfind

# Install dependencies
npm install
```

### Run Automated Tests
```bash
npm test
```
Tests the validation rules, Nigerian Naira formatters, cosine similarity, attribute weighting, composite score calculations, and catalog integrity.

### Run Local Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:3000`.

### Build for Production
```bash
npm run build
```
Creates an optimized, minified bundle in `dist/` ready for Firebase Hosting deployment.

---

## 7. Firebase & Gemini Setup

1. Copy `.env.example` to `.env` and insert your Gemini API Key:
   ```bash
   cp .env.example .env
   ```
2. For Firebase deployment:
   ```bash
   firebase login
   firebase init
   firebase deploy
   ```
3. To seed Firestore with all 120 products:
   ```bash
   npm run seed
   ```

---

## 8. License
MIT License. Built for modern ecommerce discovery.
