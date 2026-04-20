// curator.js - Curates personalized outfits using Anthropic API
//
// This module:
// - Reads the outfit curation prompt from prompts/curator.txt
// - Takes intent object and products array as input
// - Filters products from catalog.json based on budget and categories
// - Calls Anthropic Claude API to curate the outfit
// - Returns parsed JSON outfit object

require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

// ==============================================================================
// CONFIGURATION
// ==============================================================================

// Initialize Anthropic client with extended timeout
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  timeout: 120000, // 2 minutes
  maxRetries: 2
});

// Default model to use
const MODEL = 'claude-sonnet-4-6';

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Load the outfit curation prompt from file
 * @returns {string} - The prompt template
 */
function loadCuratorPrompt() {
  const promptPath = path.join(__dirname, 'prompts', 'curator.txt');
  try {
    return fs.readFileSync(promptPath, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to load curator prompt: ${error.message}`);
  }
}

/**
 * Load products from catalog.json
 * @returns {Array} - Array of product objects
 */
function loadCatalog() {
  const catalogPath = path.join(__dirname, 'catalog.json');
  try {
    const catalogData = fs.readFileSync(catalogPath, 'utf-8');
    const catalog = JSON.parse(catalogData);
    return catalog.products || [];
  } catch (error) {
    throw new Error(`Failed to load catalog: ${error.message}`);
  }
}

/**
 * Filter products based on intent
 * @param {Array} products - All products from catalog
 * @param {Object} intent - User's shopping intent
 * @returns {Array} - Filtered products
 */
function filterProducts(products, intent) {
  const budget = intent.budget_aed || 500;
  const categoriesNeeded = intent.categories_needed || ['top', 'bottom', 'shoes', 'bag'];

  // Filter products that:
  // 1. Are in the needed categories
  // 2. Are within budget (we want individual items under budget, not total)
  // 3. Are in stock
  const filtered = products.filter(product => {
    // Check if product category matches needed categories
    const categoryMatch = categoriesNeeded.some(cat => {
      if (cat === 'bag' || cat === 'accessory') {
        // Match both bag and accessory for bag category
        return product.category === 'bag' || product.category === 'accessory';
      }
      return product.category === cat;
    });

    // Check if product is within reasonable individual price
    // (we want items that when combined stay within budget)
    const priceReasonable = product.price <= budget * 0.6; // No single item should be more than 60% of budget

    // Check stock
    const inStock = product.in_stock !== false;

    return categoryMatch && priceReasonable && inStock;
  });

  return filtered;
}

/**
 * Extract JSON from response that might contain markdown code blocks
 * @param {string} text - Response text
 * @returns {string} - Extracted JSON string
 */
function extractJSON(text) {
  // Remove markdown code blocks if present
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
                   text.match(/```\s*([\s\S]*?)\s*```/);

  if (jsonMatch) {
    return jsonMatch[1].trim();
  }

  // If no code blocks, return as-is
  return text.trim();
}

// ==============================================================================
// MAIN FUNCTION
// ==============================================================================

/**
 * Curate a personalized outfit based on user intent
 * @param {Object} intent - User's shopping intent
 * @param {Array} products - Optional array of products (if not provided, loads from catalog)
 * @returns {Promise<Object>} - Curated outfit object
 */
async function curateOutfit(intent, products = null) {
  console.log('👗 Curating personalized outfit...\n');

  if (!intent || typeof intent !== 'object') {
    throw new Error('Intent must be a valid object');
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY not found in environment variables. Please set it in .env file');
  }

  try {
    // Load products from catalog if not provided
    if (!products) {
      console.log('✓ Loading products from catalog...');
      products = loadCatalog();
    }

    // Filter products based on intent
    console.log('✓ Filtering products based on intent...');
    const filteredProducts = filterProducts(products, intent);
    console.log(`✓ Found ${filteredProducts.length} relevant products`);

    if (filteredProducts.length === 0) {
      throw new Error('No products found matching the intent criteria');
    }

    // Load the curator prompt
    const promptTemplate = loadCuratorPrompt();
    console.log('✓ Loaded curation prompt');

    // Replace placeholders in prompt
    const systemPrompt = promptTemplate
      .replace('{intent}', JSON.stringify(intent, null, 2))
      .replace('{products}', JSON.stringify(filteredProducts, null, 2));

    // Call Anthropic API
    console.log('✓ Calling Anthropic API...');
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: 'Please curate an outfit for this customer based on their intent and the available products.'
        }
      ]
    });

    // Extract the response text
    const responseText = message.content[0].text;
    console.log('✓ Received response from API\n');

    // Extract and parse JSON
    const jsonText = extractJSON(responseText);
    const outfit = JSON.parse(jsonText);

    console.log('✓ Successfully curated outfit\n');
    return outfit;

  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse outfit JSON: ${error.message}`);
    } else if (error.status === 401) {
      throw new Error('Invalid Anthropic API key. Please check your .env file');
    } else if (error.status === 429) {
      throw new Error('Anthropic API rate limit exceeded. Please try again later');
    } else {
      throw new Error(`Failed to curate outfit: ${error.message}`);
    }
  }
}

// ==============================================================================
// TEST FUNCTION
// ==============================================================================

/**
 * Test the outfit curation with sample intent
 */
async function testOutfitCuration() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING OUTFIT CURATION');
  console.log('='.repeat(70) + '\n');

  // Sample intent objects
  const testIntents = [
    {
      occasion: 'work',
      budget_aed: 500,
      style_signals: ['relaxed', 'professional', 'modest'],
      size: 'M',
      categories_needed: ['top', 'bottom', 'shoes', 'bag'],
      mood_context: 'returning from maternity leave, needs comfortable work outfits',
      color_preferences: ['neutral', 'black'],
      avoid: ['tight', 'sheer']
    },
    {
      occasion: 'casual',
      budget_aed: 400,
      style_signals: ['comfortable', 'modest', 'trendy'],
      size: 'L',
      categories_needed: ['dress', 'shoes', 'bag'],
      mood_context: 'weekend outing with family',
      color_preferences: ['pastel', 'floral'],
      avoid: ['revealing']
    }
  ];

  for (let i = 0; i < testIntents.length; i++) {
    console.log(`Test ${i + 1}/${testIntents.length}`);
    console.log('─'.repeat(70));
    console.log('Intent:');
    console.log(JSON.stringify(testIntents[i], null, 2));
    console.log('\n');

    try {
      const outfit = await curateOutfit(testIntents[i]);

      console.log('👗 Curated Outfit:');
      console.log(JSON.stringify(outfit, null, 2));
      console.log('\n');

    } catch (error) {
      console.error(`❌ Test ${i + 1} failed:`, error.message);
      console.log('\n');
    }
  }

  console.log('='.repeat(70));
  console.log('✅ Outfit curation tests complete\n');
}

// ==============================================================================
// EXPORTS
// ==============================================================================

module.exports = {
  curateOutfit,
  filterProducts,
  loadCatalog,
  testOutfitCuration
};

// ==============================================================================
// RUN TEST IF EXECUTED DIRECTLY
// ==============================================================================

if (require.main === module) {
  testOutfitCuration().catch(error => {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  });
}
