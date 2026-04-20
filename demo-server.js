// demo-server.js - Simple Express server for demo
// Handles API calls to Anthropic and serves catalog.json

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { extractIntent } = require('./intent');
const { curateOutfit, loadCatalog } = require('./curator');
const { fetchLandmarkCatalog } = require('./serpapi');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files from current directory

// API endpoint for processing shopping requests
app.post('/api/shop', async (req, res) => {
  console.log('\n🛍️  Incoming shopping request...');

  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`User message: "${message}"`);

    // Step 1: Extract intent
    console.log('Step 1: Extracting intent...');
    const intent = await extractIntent(message);
    console.log(`✓ Intent: ${intent.occasion}, Budget: AED ${intent.budget_aed}`);

    // Step 2: Fetch live products from Google Shopping
    console.log('Step 2: Fetching live products...');
    const budget = intent.budget_aed || 500;
    const maxItemPrice = budget * 0.6;

    const allProducts = await fetchLandmarkCatalog(maxItemPrice);
    console.log(`✓ Fetched ${allProducts.length} live products`);

    const affordableProducts = allProducts.filter(p => {
      return p.price <= maxItemPrice && p.in_stock !== false;
    });
    console.log(`✓ Found ${affordableProducts.length} affordable products`);

    if (affordableProducts.length === 0) {
      return res.json({
        error: 'NO_PRODUCTS',
        message: `No products found within budget of AED ${budget}`,
        suggestion: `Try increasing your budget to AED ${Math.ceil(budget * 1.3)}`
      });
    }

    // Step 3: Curate outfit
    console.log('Step 3: Curating outfit...');
    const outfit = await curateOutfit(intent, affordableProducts);
    console.log(`✓ Outfit curated: ${outfit.outfit_name}`);
    console.log(`✓ Total: AED ${outfit.total_price}`);

    // Return the outfit
    res.json({
      success: true,
      intent: intent,
      outfit: outfit
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    res.status(500).json({
      error: 'SERVER_ERROR',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log('\n' + '='.repeat(70));
  console.log('🚀 OpenClaw Shopping Assistant Demo Server');
  console.log('='.repeat(70));
  console.log(`\n✓ Server running at: http://localhost:${PORT}`);
  console.log(`✓ Open demo at: http://localhost:${PORT}/demo/index.html`);
  console.log(`\n✓ API endpoint: http://localhost:${PORT}/api/shop`);
  console.log(`✓ Health check: http://localhost:${PORT}/api/health`);
  console.log('\n' + '='.repeat(70) + '\n');
});
