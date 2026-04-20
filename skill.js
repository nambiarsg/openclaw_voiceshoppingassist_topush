// skill.js - OpenClaw Shopping Assistant Skill
//
// Main entry point for the OpenClaw skill.
// Coordinates intent extraction, product filtering, and outfit curation.

require('dotenv').config();
const { extractIntent } = require('./intent');
const { curateOutfit, loadCatalog } = require('./curator');
const { fetchLandmarkCatalog } = require('./serpapi');

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Format the outfit recommendation as a readable WhatsApp message
 * @param {Object} outfit - Curated outfit object
 * @param {Object} intent - User's shopping intent
 * @returns {string} - Formatted message
 */
function formatOutfitMessage(outfit, intent) {
  const budgetStatus = outfit.within_budget ? '✅' : '⚠️';

  let message = `👗 Your Personal Landmark Look\n\n`;
  message += `Occasion: ${intent.occasion || 'Casual'}\n`;
  message += `Budget: AED ${intent.budget_aed} | Total: AED ${outfit.total_price} ${budgetStatus}\n\n`;

  // Format each item in the outfit
  outfit.items.forEach(item => {
    // Category emoji
    const emoji = getCategoryEmoji(item.category);

    message += `${emoji} ${item.category.toUpperCase()} — ${item.brand}\n`;
    message += `${item.name} — AED ${item.price}\n`;

    if (item.url) {
      message += `🔗 ${item.url}\n`;
    }

    if (item.reason) {
      message += `💡 ${item.reason}\n`;
    }

    message += `\n`;
  });

  // Add stylist's note
  if (outfit.stylist_note) {
    message += `✨ Stylist's Note:\n${outfit.stylist_note}\n\n`;
  }

  // Add call to action
  message += `Reply 'different style' or 'adjust budget' to refine.`;

  return message;
}

/**
 * Get emoji for product category
 * @param {string} category - Product category
 * @returns {string} - Emoji
 */
function getCategoryEmoji(category) {
  const emojiMap = {
    'top': '👚',
    'bottom': '👖',
    'dress': '👗',
    'shoes': '👟',
    'bag': '👜',
    'accessory': '💍'
  };
  return emojiMap[category] || '🛍️';
}

/**
 * Create a friendly error message
 * @param {string} errorType - Type of error
 * @param {Object} context - Additional context
 * @returns {string} - Error message
 */
function createErrorMessage(errorType, context = {}) {
  switch (errorType) {
    case 'NO_PRODUCTS':
      return `😔 Sorry, we couldn't find products matching your budget of AED ${context.budget}.\n\n` +
             `💡 Try:\n` +
             `• Increasing your budget to AED ${Math.ceil(context.budget * 1.3)}\n` +
             `• Selecting fewer categories\n` +
             `• Choosing a more casual occasion\n\n` +
             `Reply with your updated preferences!`;

    case 'MISSING_CATEGORIES':
      return `😔 We're missing some items in our catalog for your request.\n\n` +
             `We found: ${context.available.join(', ')}\n` +
             `Missing: ${context.missing.join(', ')}\n\n` +
             `Would you like us to curate an outfit with what we have?`;

    case 'API_ERROR':
      return `😔 Oops! We're having trouble connecting to our styling service.\n\n` +
             `Please try again in a moment. If the issue persists, contact support.\n\n` +
             `Error: ${context.message}`;

    case 'INTENT_ERROR':
      return `😔 I didn't quite understand your request.\n\n` +
             `💡 Try something like:\n` +
             `"I need a work outfit for next week, budget 500 AED"\n` +
             `"Looking for casual weekend wear, around 400 dirhams"\n` +
             `"Need something for a wedding, budget 800 AED"`;

    default:
      return `😔 Something went wrong. Please try again or contact support.\n\n` +
             `Error: ${context.message || 'Unknown error'}`;
  }
}

// ==============================================================================
// MAIN HANDLER
// ==============================================================================

/**
 * Main OpenClaw skill handler
 * @param {Object} message - Incoming message object
 * @param {Object} context - OpenClaw context
 * @returns {Promise<string>} - Response message
 */
async function handler(message, context) {
  console.log('\n🛍️  OpenClaw Shopping Assistant activated');
  console.log('─'.repeat(70));
  console.log(`User message: "${message.text}"\n`);

  try {
    // Step 1: Extract intent from user message
    console.log('Step 1: Extracting intent...');
    const intent = await extractIntent(message.text);
    console.log(`✓ Intent extracted: ${intent.occasion}, Budget: AED ${intent.budget_aed}`);

    // Step 2: Fetch live products from Google Shopping
    console.log('\nStep 2: Fetching live products...');
    const budget = intent.budget_aed || 500;
    const categoriesNeeded = intent.categories_needed || ['top', 'bottom', 'shoes', 'bag'];

    // Fetch products with max price of 60% of budget (to allow room for complete outfit)
    const maxItemPrice = budget * 0.6;
    const allProducts = await fetchLandmarkCatalog(maxItemPrice);
    console.log(`✓ Fetched ${allProducts.length} live products from Google Shopping`);

    // Additional filtering for safety (already filtered by SerpAPI)
    const affordableProducts = allProducts.filter(p => {
      return p.price <= maxItemPrice && p.in_stock !== false;
    });
    console.log(`✓ Found ${affordableProducts.length} products within budget`);

    // Check if we have products in needed categories
    const availableCategories = new Set(affordableProducts.map(p => p.category));
    const missingCategories = categoriesNeeded.filter(cat => {
      if (cat === 'bag' || cat === 'accessory') {
        return !availableCategories.has('bag') && !availableCategories.has('accessory');
      }
      return !availableCategories.has(cat);
    });

    if (affordableProducts.length === 0) {
      console.log('✗ No products found within budget');
      return createErrorMessage('NO_PRODUCTS', { budget });
    }

    if (missingCategories.length > 0 && missingCategories.length === categoriesNeeded.length) {
      console.log(`✗ Missing all required categories: ${missingCategories.join(', ')}`);
      return createErrorMessage('MISSING_CATEGORIES', {
        available: Array.from(availableCategories),
        missing: missingCategories
      });
    }

    // Step 3: Curate outfit
    console.log('\nStep 3: Curating personalized outfit...');
    const outfit = await curateOutfit(intent, affordableProducts);
    console.log(`✓ Outfit curated: ${outfit.outfit_name}`);
    console.log(`✓ Total price: AED ${outfit.total_price}`);
    console.log(`✓ Within budget: ${outfit.within_budget ? 'Yes' : 'No'}`);

    // Step 4: Format and return response
    console.log('\nStep 4: Formatting response...');
    const response = formatOutfitMessage(outfit, intent);
    console.log('✓ Response formatted\n');
    console.log('─'.repeat(70));
    console.log('Response preview:');
    console.log(response.substring(0, 200) + '...\n');

    return response;

  } catch (error) {
    console.error('\n❌ Error in handler:', error.message);
    console.error(error.stack);

    // Determine error type and return appropriate message
    if (error.message.includes('extract intent')) {
      return createErrorMessage('INTENT_ERROR', { message: error.message });
    } else if (error.message.includes('API')) {
      return createErrorMessage('API_ERROR', { message: error.message });
    } else {
      return createErrorMessage('GENERIC', { message: error.message });
    }
  }
}

// ==============================================================================
// OPENCLAW SKILL DEFINITION
// ==============================================================================

module.exports = {
  name: 'landmark-shopping-assistant',
  description: 'Personal shopping assistant across Landmark Group brands (Max Fashion, Centerpoint)',
  version: '1.0.0',
  triggers: ['shop', 'outfit', 'wear', 'shopping', 'clothes', 'style', 'dress', 'fashion'],
  handler: handler
};

// ==============================================================================
// TEST FUNCTION
// ==============================================================================

/**
 * Test the skill with a sample message
 */
async function testSkill() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING OPENCLAW SHOPPING ASSISTANT SKILL');
  console.log('='.repeat(70) + '\n');

  // Simulate OpenClaw message object
  const testMessage = {
    text: "I'm going back to work after maternity leave next week, want something professional but comfortable, budget 600 dirhams",
    from: 'test-user',
    timestamp: new Date().toISOString()
  };

  // Simulate OpenClaw context
  const testContext = {
    user: {
      id: 'test-user-123',
      name: 'Test User'
    },
    platform: 'whatsapp'
  };

  try {
    console.log('📱 Simulating incoming message:');
    console.log(`"${testMessage.text}"\n`);

    const response = await handler(testMessage, testContext);

    console.log('='.repeat(70));
    console.log('✅ SKILL TEST COMPLETE\n');
    console.log('📤 Final Response to User:');
    console.log('='.repeat(70));
    console.log(response);
    console.log('='.repeat(70) + '\n');

  } catch (error) {
    console.error('\n❌ TEST FAILED');
    console.error('Error:', error.message);
    console.error('\nStack trace:', error.stack);
    console.log('\n' + '='.repeat(70) + '\n');
  }
}

// ==============================================================================
// RUN TEST IF EXECUTED DIRECTLY
// ==============================================================================

if (require.main === module) {
  testSkill().catch(error => {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  });
}
