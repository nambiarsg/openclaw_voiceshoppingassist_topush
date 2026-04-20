// serpapi.js - Fetches real Landmark products from Google Shopping using SerpAPI
//
// This module:
// - Searches Google Shopping for Max Fashion and Centerpoint products
// - Extracts product data (name, price, image, URL)
// - Filters by price and removes duplicates
// - Returns live product catalog for outfit curation

require('dotenv').config();
const { getJson } = require('serpapi');

// ==============================================================================
// CONFIGURATION
// ==============================================================================

// Search queries for different product categories
const SEARCHES = [
  { query: "Max Fashion women workwear UAE", category: "top", brand: "Max Fashion" },
  { query: "Max Fashion women trousers UAE", category: "bottom", brand: "Max Fashion" },
  { query: "Max Fashion women dress UAE", category: "dress", brand: "Max Fashion" },
  { query: "Centerpoint women shoes UAE", category: "shoes", brand: "Centerpoint" },
  { query: "Centerpoint women bag UAE", category: "bag", brand: "Centerpoint" },
  { query: "Max Fashion women abaya UAE", category: "dress", brand: "Max Fashion" },
  { query: "Centerpoint women accessories UAE", category: "accessory", brand: "Centerpoint" }
];

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Extract numeric price from price string
 * @param {string} priceStr - Price string like "AED 129.00" or "129"
 * @returns {number} - Numeric price value
 */
function extractPrice(priceStr) {
  if (!priceStr) return null;

  // Remove currency symbols and text, extract first number
  const match = String(priceStr).match(/[\d,]+\.?\d*/);
  if (!match) return null;

  // Remove commas and convert to number
  return parseFloat(match[0].replace(/,/g, ''));
}

/**
 * Generate unique product ID from URL or title
 * @param {Object} product - Product object
 * @returns {string} - Unique ID
 */
function generateProductId(product) {
  const source = product.url || product.name || '';
  // Simple hash function
  let hash = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return `SERP${Math.abs(hash)}`;
}

/**
 * Search Google Shopping for products
 * @param {string} query - Search query
 * @param {string} category - Product category
 * @param {string} brand - Brand name
 * @param {number} maxPrice - Maximum price filter
 * @returns {Promise<Array>} - Array of product objects
 */
async function searchLandmarkProducts(query, category, brand, maxPrice) {
  console.log(`🔍 Searching: "${query}"...`);

  try {
    const params = {
      engine: "google_shopping",
      q: query,
      location: "Dubai, United Arab Emirates",
      hl: "en",
      gl: "ae",
      api_key: process.env.SERPAPI_KEY
    };

    const results = await getJson(params);

    if (!results.shopping_results || results.shopping_results.length === 0) {
      console.log(`  ⚠️ No results found for "${query}"`);
      return [];
    }

    // Transform results into our product format
    const products = results.shopping_results
      .filter(item => {
        // Filter by price if available
        if (maxPrice && item.price) {
          const price = extractPrice(item.price);
          return price && price <= maxPrice;
        }
        return true;
      })
      .map(item => {
        const price = extractPrice(item.price) || 0;

        return {
          id: generateProductId(item),
          brand: brand,
          name: item.title || 'Unknown Product',
          price: price,
          currency: "AED",
          category: category,
          occasion: inferOccasion(item.title, category),
          style: inferStyle(item.title),
          url: item.link || item.product_link || '',
          image: item.thumbnail || item.image || '',
          in_stock: true,
          source: "Google Shopping"
        };
      })
      .filter(p => p.price > 0); // Remove products with no price

    console.log(`  ✓ Found ${products.length} products`);
    return products;

  } catch (error) {
    console.error(`  ❌ Error searching "${query}":`, error.message);
    return [];
  }
}

/**
 * Infer occasion from product title
 * @param {string} title - Product title
 * @param {string} category - Product category
 * @returns {Array} - Array of occasion tags
 */
function inferOccasion(title, category) {
  const titleLower = title.toLowerCase();
  const occasions = [];

  if (titleLower.match(/work|office|professional|formal|business/)) {
    occasions.push('work');
  }
  if (titleLower.match(/casual|everyday|relaxed/)) {
    occasions.push('casual');
  }
  if (titleLower.match(/evening|party|night|cocktail/)) {
    occasions.push('evening');
  }
  if (titleLower.match(/eid|festive|celebration/)) {
    occasions.push('eid');
  }
  if (titleLower.match(/beach|resort|summer/)) {
    occasions.push('beach');
  }
  if (titleLower.match(/wedding|bridal|elegant/)) {
    occasions.push('wedding');
  }

  // Default occasions based on category
  if (occasions.length === 0) {
    if (category === 'dress') {
      occasions.push('casual', 'evening');
    } else {
      occasions.push('casual', 'work');
    }
  }

  return occasions;
}

/**
 * Infer style from product title
 * @param {string} title - Product title
 * @returns {Array} - Array of style tags
 */
function inferStyle(title) {
  const titleLower = title.toLowerCase();
  const styles = [];

  if (titleLower.match(/relaxed|loose|comfortable|oversized/)) {
    styles.push('relaxed');
  }
  if (titleLower.match(/minimal|simple|basic|classic/)) {
    styles.push('minimal');
  }
  if (titleLower.match(/modest|covered|long/)) {
    styles.push('modest');
  }
  if (titleLower.match(/trend|fashion|modern|contemporary/)) {
    styles.push('trendy');
  }
  if (titleLower.match(/elegant|sophisticated|chic/)) {
    styles.push('elegant');
  }

  // Default styles
  if (styles.length === 0) {
    styles.push('casual');
  }

  return styles;
}

/**
 * Remove duplicate products based on similar titles and prices
 * @param {Array} products - Array of products
 * @returns {Array} - Deduplicated products
 */
function removeDuplicates(products) {
  const seen = new Set();
  const unique = [];

  for (const product of products) {
    // Create a signature from normalized title and price
    const signature = `${product.name.toLowerCase().substring(0, 30)}_${product.price}_${product.category}`;

    if (!seen.has(signature)) {
      seen.add(signature);
      unique.push(product);
    }
  }

  return unique;
}

// ==============================================================================
// MAIN FUNCTION
// ==============================================================================

/**
 * Fetch complete Landmark product catalog from Google Shopping
 * @param {number} maxPrice - Maximum price per item (optional)
 * @returns {Promise<Array>} - Array of product objects
 */
async function fetchLandmarkCatalog(maxPrice = null) {
  console.log('\n🛍️  Fetching live Landmark products from Google Shopping...');
  console.log('─'.repeat(70));

  if (!process.env.SERPAPI_KEY) {
    throw new Error('SERPAPI_KEY not found in environment variables. Please set it in .env file');
  }

  try {
    const allProducts = [];

    // Run all searches sequentially to avoid rate limiting
    for (const search of SEARCHES) {
      const products = await searchLandmarkProducts(
        search.query,
        search.category,
        search.brand,
        maxPrice
      );
      allProducts.push(...products);

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Remove duplicates
    const uniqueProducts = removeDuplicates(allProducts);

    console.log('─'.repeat(70));
    console.log(`✓ Total products found: ${allProducts.length}`);
    console.log(`✓ After removing duplicates: ${uniqueProducts.length}`);

    if (maxPrice) {
      console.log(`✓ Filtered by max price: AED ${maxPrice}`);
    }

    console.log('─'.repeat(70) + '\n');

    return uniqueProducts;

  } catch (error) {
    console.error('❌ Error fetching catalog:', error.message);
    throw error;
  }
}

// ==============================================================================
// TEST FUNCTION
// ==============================================================================

/**
 * Test the SerpAPI integration
 */
async function testSerpAPI() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING SERPAPI INTEGRATION');
  console.log('='.repeat(70) + '\n');

  try {
    // Fetch products with max price of 600 AED
    const products = await fetchLandmarkCatalog(600);

    console.log('📊 Test Results:');
    console.log(`   Total products found: ${products.length}`);
    console.log('');

    if (products.length === 0) {
      console.log('⚠️  No products found. Check your SerpAPI key or try different search queries.');
      return;
    }

    // Show sample products from different categories
    console.log('📦 Sample Products:\n');

    const categories = ['top', 'bottom', 'dress', 'shoes', 'bag'];
    let samplesShown = 0;

    for (const cat of categories) {
      const sample = products.find(p => p.category === cat);
      if (sample && samplesShown < 2) {
        console.log(`${samplesShown + 1}. ${sample.brand} - ${sample.category.toUpperCase()}`);
        console.log(`   Name: ${sample.name}`);
        console.log(`   Price: AED ${sample.price}`);
        console.log(`   URL: ${sample.url}`);
        console.log(`   Image: ${sample.image}`);
        console.log(`   ✓ Image is real URL: ${sample.image.startsWith('http')}`);
        console.log('');
        samplesShown++;
      }
      if (samplesShown >= 2) break;
    }

    // Category breakdown
    console.log('📂 Products by Category:');
    const categoryCounts = {};
    products.forEach(p => {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    });
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      console.log(`   ${cat}: ${count} products`);
    });

    console.log('\n' + '='.repeat(70));
    console.log('✅ SERPAPI TEST COMPLETE');
    console.log('='.repeat(70) + '\n');

  } catch (error) {
    console.error('\n❌ TEST FAILED');
    console.error('Error:', error.message);
    console.error('\nStack trace:', error.stack);
    console.log('\n' + '='.repeat(70) + '\n');
  }
}

// ==============================================================================
// EXPORTS
// ==============================================================================

module.exports = {
  fetchLandmarkCatalog,
  searchLandmarkProducts,
  testSerpAPI
};

// ==============================================================================
// RUN TEST IF EXECUTED DIRECTLY
// ==============================================================================

if (require.main === module) {
  testSerpAPI().catch(error => {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  });
}
