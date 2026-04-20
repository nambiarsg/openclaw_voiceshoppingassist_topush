// openclaw-skill.js - OpenClaw WhatsApp Skill
//
// This is the official OpenClaw skill format that OpenClaw loads and executes
// when a WhatsApp message comes in.

require('dotenv').config();
const { extractIntent } = require('./intent');
const { curateOutfit } = require('./curator');
const { fetchLandmarkCatalog } = require('./serpapi');

// ==============================================================================
// OPENCLAW SKILL DEFINITION
// ==============================================================================

module.exports = {
  name: "landmark-shopping-assistant",
  version: "1.0.0",
  description: "Personal shopping assistant across Max Fashion and Centerpoint",

  // Trigger when message contains these words
  triggers: {
    keywords: ["shop", "outfit", "wear", "clothes", "dress", "shoes", "style", "buy", "looking for", "shopping", "fashion", "budget"]
  },

  // Main handler called by OpenClaw when triggered
  handler: async ({ message, reply, memory }) => {
    console.log('\n🛍️  OpenClaw Shopping Assistant activated');
    console.log('─'.repeat(70));
    console.log(`User message: "${message.text}"`);

    try {
      // Send initial acknowledgment
      await reply('🛍️ *Let me find the perfect outfit for you...*\n\n⏳ This will take 1-2 minutes as I search live products from Max Fashion and Centerpoint.');

      // Step 1: Extract intent from user message
      console.log('\nStep 1: Extracting intent...');
      const intent = await extractIntent(message.text);
      console.log(`✓ Intent: ${intent.occasion}, Budget: AED ${intent.budget_aed}`);

      // Store user preferences in memory for future sessions
      if (memory) {
        memory.lastBudget = intent.budget_aed;
        memory.lastOccasion = intent.occasion;
        memory.stylePreferences = intent.style_signals;
      }

      // Step 2: Fetch live products from Google Shopping
      console.log('\nStep 2: Fetching live products from Google Shopping...');
      const budget = intent.budget_aed || 500;
      const maxItemPrice = budget * 0.6; // Leave room for complete outfit

      const allProducts = await fetchLandmarkCatalog(maxItemPrice);
      console.log(`✓ Found ${allProducts.length} products within budget`);

      if (allProducts.length === 0) {
        await reply(`😔 Sorry, I couldn't find products within your budget of AED ${budget}.\n\n💡 *Try:*\n• Increasing your budget to AED ${Math.ceil(budget * 1.3)}\n• Being more flexible with categories\n\nReply with your updated preferences!`);
        return;
      }

      // Filter products (already filtered by SerpAPI, but double-check)
      const affordableProducts = allProducts.filter(p => {
        return p.price <= maxItemPrice && p.in_stock !== false;
      });

      // Step 3: Curate personalized outfit
      console.log('\nStep 3: Curating outfit with Anthropic AI...');
      const outfit = await curateOutfit(intent, affordableProducts);
      console.log(`✓ Outfit curated: ${outfit.outfit_name}`);
      console.log(`✓ Total price: AED ${outfit.total_price}`);

      // Step 4: Format response for WhatsApp
      const response = formatWhatsAppMessage(outfit, intent);

      // Step 5: Send back via OpenClaw reply
      await reply(response);

      console.log('✓ Response sent successfully!\n');
      console.log('─'.repeat(70) + '\n');

    } catch (error) {
      console.error('\n❌ Error in handler:', error.message);
      console.error(error.stack);

      // Send user-friendly error message
      if (error.message.includes('extract intent')) {
        await reply('😔 I didn\'t quite understand your request.\n\n💡 *Try something like:*\n"I need a work outfit for next week, budget 500 AED"\n"Looking for casual weekend wear, around 400 dirhams"\n"Need something for a wedding, budget 800 AED"');
      } else if (error.message.includes('API')) {
        await reply(`😔 Oops! We're having trouble connecting to our styling service.\n\nPlease try again in a moment. If the issue persists, contact support.\n\n_Error: ${error.message}_`);
      } else {
        await reply(`😔 Something went wrong. Please try again or contact support.\n\n_Error: ${error.message}_`);
      }
    }
  }
};

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Format outfit for WhatsApp with proper markdown
 * WhatsApp supports: *bold*, _italic_, ~strikethrough~
 * @param {Object} outfit - Curated outfit
 * @param {Object} intent - User intent
 * @returns {string} - Formatted WhatsApp message
 */
function formatWhatsAppMessage(outfit, intent) {
  const budgetStatus = outfit.within_budget ? '✅' : '⚠️';

  let message = '👗 *Your Landmark Look*\n\n';

  // Format each item in the outfit
  outfit.items.forEach(item => {
    const emoji = getCategoryEmoji(item.category);

    message += `${emoji} *${item.category.toUpperCase()} — ${item.brand}*\n`;
    message += `${item.name} — AED ${item.price}\n`;

    if (item.url) {
      message += `🔗 ${shortenUrl(item.url)}\n`;
    }

    if (item.reason) {
      message += `_${item.reason}_\n`;
    }

    message += `\n`;
  });

  // Add budget summary
  message += `💰 *Total: AED ${outfit.total_price} / ${intent.budget_aed} AED budget* ${budgetStatus}\n\n`;

  // Add stylist's note
  if (outfit.stylist_note) {
    message += `✨ *Stylist's Note:*\n`;
    message += `_${outfit.stylist_note}_\n\n`;
  }

  // Add call to action
  message += `_Reply *'different style'* or *'more budget'* to refine_`;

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
 * Shorten URL for better WhatsApp display
 * @param {string} url - Full URL
 * @returns {string} - Shortened URL
 */
function shortenUrl(url) {
  try {
    const urlObj = new URL(url);
    // Extract domain and path
    const domain = urlObj.hostname.replace('www.', '');
    const path = urlObj.pathname.split('/').slice(0, 2).join('/');
    return `${domain}${path}...`;
  } catch {
    // If URL parsing fails, just return first 50 chars
    return url.substring(0, 50) + '...';
  }
}

// ==============================================================================
// MEMORY HELPERS
// ==============================================================================

/**
 * Get user's previous preferences from memory
 * @param {Object} memory - OpenClaw memory object
 * @returns {Object} - User preferences
 */
function getUserPreferences(memory) {
  return {
    lastBudget: memory?.lastBudget || null,
    lastOccasion: memory?.lastOccasion || null,
    stylePreferences: memory?.stylePreferences || [],
    size: memory?.size || null
  };
}

/**
 * Save user preferences to memory
 * @param {Object} memory - OpenClaw memory object
 * @param {Object} intent - Current intent
 */
function saveUserPreferences(memory, intent) {
  if (!memory) return;

  memory.lastBudget = intent.budget_aed;
  memory.lastOccasion = intent.occasion;
  memory.stylePreferences = intent.style_signals;
  if (intent.size) {
    memory.size = intent.size;
  }
}
