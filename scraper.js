// scraper.js - Scrapes Max Fashion & Centerpoint using Puppeteer
//
// This module handles web scraping for fashion products from:
// - Max Fashion website
// - Centerpoint website
//
// Uses Puppeteer (headless Chrome) with stealth plugin to bypass Cloudflare
// Supports Bright Data proxies for bypassing anti-bot protection

require('dotenv').config();
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

// Use stealth plugin to avoid detection by Cloudflare and other anti-bot systems
puppeteer.use(StealthPlugin());

// ==============================================================================
// CONFIGURATION
// ==============================================================================

/**
 * URLs for scraping different categories from both retailers
 */
const URLS = {
  maxFashion: {
    clothing: 'https://www.maxfashion.com/ae/en/c/mxwomen-clothing',
    accessories: 'https://www.maxfashion.com/ae/en/c/mxwomen?q=%3Abadge.invisible%3AWACC%3Aindex%3Arecent-products'
  },
  centerpoint: {
    clothing: 'https://www.centrepointstores.com/ae/en/c/women-clothing',
    shoes: 'https://www.centrepointstores.com/ae/en/c/women-shoes',
    accessories: 'https://www.centrepointstores.com/ae/en/c/women?q=allCategories:women-clothingaccessories:allCategories:women-bagsandwallets:allCategories:women-watchesandjewellery:allCategories:women-sunglasses:allCategories:women-headwear'
  }
};

/**
 * Delay between page loads to avoid rate limiting (in milliseconds)
 */
const PAGE_LOAD_DELAY = 2500; // 2.5 seconds

// ==============================================================================
// BROWSER & PAGE UTILITIES
// ==============================================================================

/**
 * Launch a headless Chrome browser with realistic settings
 * Supports Bright Data proxies for bypassing Cloudflare
 * @returns {Promise<Browser>} - Puppeteer browser instance
 */
async function launchBrowser() {
  console.log('🚀 Launching headless Chrome browser...');

  const launchArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--disable-gpu',
    '--window-size=1920x1080',
    '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ];

  // Add Bright Data proxy if configured
  if (process.env.USE_BRIGHTDATA_PROXY === 'true') {
    const proxyHost = process.env.BRIGHTDATA_PROXY_HOST || 'brd.superproxy.io';
    const proxyPort = process.env.BRIGHTDATA_PROXY_PORT || '22225';
    const proxyUrl = `http://${proxyHost}:${proxyPort}`;

    launchArgs.push(`--proxy-server=${proxyUrl}`);
    console.log(`✓ Using Bright Data proxy: ${proxyUrl}`);
  }

  const browser = await puppeteer.launch({
    headless: true, // Run in headless mode (no visible window)
    args: launchArgs,
    defaultViewport: {
      width: 1920,
      height: 1080
    }
  });

  // Authenticate with Bright Data proxy if credentials provided
  if (process.env.USE_BRIGHTDATA_PROXY === 'true' && process.env.BRIGHTDATA_PROXY_USERNAME) {
    const pages = await browser.pages();
    const page = pages[0] || await browser.newPage();

    await page.authenticate({
      username: process.env.BRIGHTDATA_PROXY_USERNAME,
      password: process.env.BRIGHTDATA_PROXY_PASSWORD
    });

    console.log('✓ Authenticated with Bright Data proxy');
  }

  return browser;
}

/**
 * Add delay between requests to avoid rate limiting
 * @param {number} ms - Milliseconds to wait
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Parse price string to numeric value
 * Handles formats like "AED 149", "149 AED", "149.00", etc.
 * @param {string} priceText - Price text to parse
 * @returns {number|null} - Numeric price or null if parsing fails
 */
function parsePrice(priceText) {
  if (!priceText) return null;

  // Remove currency symbols, letters, and whitespace, keep only numbers and decimal points
  const cleanPrice = priceText.replace(/[^\d.]/g, '');
  const price = parseFloat(cleanPrice);

  return isNaN(price) ? null : price;
}

/**
 * Categorize product based on name/category text
 * @param {string} text - Product name or category
 * @returns {string} - Category: top/bottom/dress/shoes/bag/accessory
 */
function categorizeProduct(text) {
  const lowerText = text.toLowerCase();

  // Dresses
  if (lowerText.includes('dress') || lowerText.includes('gown') || lowerText.includes('frock')) {
    return 'dress';
  }

  // Bottoms
  if (lowerText.includes('pant') || lowerText.includes('jeans') || lowerText.includes('trouser') ||
      lowerText.includes('skirt') || lowerText.includes('short') || lowerText.includes('legging')) {
    return 'bottom';
  }

  // Shoes
  if (lowerText.includes('shoe') || lowerText.includes('sandal') || lowerText.includes('heel') ||
      lowerText.includes('boot') || lowerText.includes('sneaker') || lowerText.includes('slipper')) {
    return 'shoes';
  }

  // Bags
  if (lowerText.includes('bag') || lowerText.includes('purse') || lowerText.includes('wallet') ||
      lowerText.includes('clutch') || lowerText.includes('backpack') || lowerText.includes('handbag')) {
    return 'bag';
  }

  // Tops (shirts, blouses, t-shirts, etc.)
  if (lowerText.includes('shirt') || lowerText.includes('blouse') || lowerText.includes('top') ||
      lowerText.includes('tee') || lowerText.includes('tunic') || lowerText.includes('sweater') ||
      lowerText.includes('cardigan') || lowerText.includes('jacket') || lowerText.includes('coat')) {
    return 'top';
  }

  // Default to accessory for jewelry, watches, sunglasses, etc.
  return 'accessory';
}

// ==============================================================================
// SHARED PAGE SCRAPER
// ==============================================================================

/**
 * Generic scraper function that works with any product listing page
 * @param {string} url - URL to scrape
 * @param {string} brand - Brand name (Max Fashion or Centerpoint)
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @param {Object} selectors - CSS selectors for the site
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapePage(url, brand, maxPrice, selectors) {
  const browser = await launchBrowser();
  const products = [];

  try {
    const page = await browser.newPage();

    // Set realistic browser properties
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-AE,en;q=0.9',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
    });

    console.log(`  📄 Loading page: ${url}`);

    // Navigate to the page
    await page.goto(url, {
      waitUntil: 'networkidle2', // Wait until network is idle
      timeout: 30000 // 30 second timeout
    });

    // Wait a bit for dynamic content to load
    await delay(3000);

    // Try to wait for product containers to appear
    try {
      await page.waitForSelector(selectors.productContainer, { timeout: 10000 });
      console.log(`  ✓ Product containers loaded`);
    } catch (err) {
      console.warn(`  ⚠️  Could not find products with selector: ${selectors.productContainer}`);
      console.warn(`  ⚠️  This selector may need adjustment. Check the page HTML.`);
      await browser.close();
      return products;
    }

    // Scroll down to trigger lazy loading
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    await delay(2000);

    // Extract product data from the page
    const scrapedProducts = await page.evaluate((selectors, brand) => {
      const products = [];
      const productElements = document.querySelectorAll(selectors.productContainer);

      productElements.forEach((elem) => {
        try {
          // Extract product name
          const nameElem = elem.querySelector(selectors.name);
          const name = nameElem ? nameElem.textContent.trim() : 'Unknown Product';

          // Extract price
          const priceElem = elem.querySelector(selectors.price);
          const priceText = priceElem ? priceElem.textContent.trim() : '';

          // Extract product URL
          const linkElem = elem.querySelector(selectors.link);
          const relativeUrl = linkElem ? linkElem.getAttribute('href') : '';

          // Make URL absolute
          let url = '';
          if (relativeUrl) {
            if (relativeUrl.startsWith('http')) {
              url = relativeUrl;
            } else if (relativeUrl.startsWith('//')) {
              url = 'https:' + relativeUrl;
            } else if (relativeUrl.startsWith('/')) {
              url = window.location.origin + relativeUrl;
            } else {
              url = window.location.origin + '/' + relativeUrl;
            }
          }

          // Extract image URL
          const imgElem = elem.querySelector(selectors.image);
          let imageSrc = '';
          if (imgElem) {
            imageSrc = imgElem.getAttribute('src') ||
                      imgElem.getAttribute('data-src') ||
                      imgElem.getAttribute('data-lazy-src') ||
                      imgElem.getAttribute('data-original') || '';
          }

          // Make image URL absolute
          let image = '';
          if (imageSrc) {
            if (imageSrc.startsWith('http')) {
              image = imageSrc;
            } else if (imageSrc.startsWith('//')) {
              image = 'https:' + imageSrc;
            } else if (imageSrc.startsWith('/')) {
              image = window.location.origin + imageSrc;
            } else {
              image = window.location.origin + '/' + imageSrc;
            }
          }

          products.push({
            brand,
            name,
            priceText,
            url,
            image
          });
        } catch (err) {
          // Skip products that fail to parse
          console.error('Error parsing product:', err);
        }
      });

      return products;
    }, selectors, brand);

    console.log(`  ✓ Extracted ${scrapedProducts.length} products from page`);

    // Process scraped products (parse price, filter, categorize)
    scrapedProducts.forEach((product) => {
      const price = parsePrice(product.priceText);

      // Skip if no price found or exceeds maxPrice
      if (!price || price > maxPrice) return;

      const category = categorizeProduct(product.name);

      products.push({
        brand: product.brand,
        name: product.name,
        price,
        currency: 'AED',
        category,
        url: product.url,
        image: product.image
      });
    });

    console.log(`  ✓ Found ${products.length} products under ${maxPrice} AED`);

  } catch (error) {
    console.error(`  ❌ Error scraping ${url}:`, error.message);
  } finally {
    await browser.close();
  }

  return products;
}

// ==============================================================================
// MAX FASHION SCRAPERS
// ==============================================================================

/**
 * Scrape women's clothing from Max Fashion
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapeMaxFashionClothing(maxPrice = Infinity) {
  console.log('🛍️  Scraping Max Fashion Clothing...');

  // NOTE: These selectors are common patterns. They may need adjustment after inspecting the actual page.
  // To find correct selectors: Open the page in Chrome, right-click on a product, select "Inspect"
  const selectors = {
    productContainer: '.product-tile, .product-item, .product-card, .product, [data-product-id]',
    name: '.product-name, .product-title, .name, h2, h3',
    price: '.price, .product-price, .sale-price, [class*="price"]',
    link: 'a',
    image: 'img'
  };

  const products = await scrapePage(
    URLS.maxFashion.clothing,
    'Max Fashion',
    maxPrice,
    selectors
  );

  await delay(PAGE_LOAD_DELAY); // Delay before next request
  return products;
}

/**
 * Scrape women's bags & accessories from Max Fashion
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapeMaxFashionAccessories(maxPrice = Infinity) {
  console.log('👜 Scraping Max Fashion Accessories...');

  // NOTE: These selectors may need adjustment after inspecting the actual page
  const selectors = {
    productContainer: '.product-tile, .product-item, .product-card, .product, [data-product-id]',
    name: '.product-name, .product-title, .name, h2, h3',
    price: '.price, .product-price, .sale-price, [class*="price"]',
    link: 'a',
    image: 'img'
  };

  const products = await scrapePage(
    URLS.maxFashion.accessories,
    'Max Fashion',
    maxPrice,
    selectors
  );

  await delay(PAGE_LOAD_DELAY); // Delay before next request
  return products;
}

// ==============================================================================
// CENTERPOINT SCRAPERS
// ==============================================================================

/**
 * Scrape women's clothing from Centerpoint
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapeCentrepointClothing(maxPrice = Infinity) {
  console.log('🛍️  Scraping Centerpoint Clothing...');

  // NOTE: These selectors may need adjustment after inspecting the actual page
  const selectors = {
    productContainer: '.product-tile, .product-item, .product-card, .product, [data-product-id]',
    name: '.product-name, .product-title, .name, h2, h3',
    price: '.price, .product-price, .sale-price, [class*="price"]',
    link: 'a',
    image: 'img'
  };

  const products = await scrapePage(
    URLS.centerpoint.clothing,
    'Centerpoint',
    maxPrice,
    selectors
  );

  await delay(PAGE_LOAD_DELAY); // Delay before next request
  return products;
}

/**
 * Scrape women's shoes from Centerpoint
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapeCentrepointShoes(maxPrice = Infinity) {
  console.log('👠 Scraping Centerpoint Shoes...');

  // NOTE: These selectors may need adjustment after inspecting the actual page
  const selectors = {
    productContainer: '.product-tile, .product-item, .product-card, .product, [data-product-id]',
    name: '.product-name, .product-title, .name, h2, h3',
    price: '.price, .product-price, .sale-price, [class*="price"]',
    link: 'a',
    image: 'img'
  };

  const products = await scrapePage(
    URLS.centerpoint.shoes,
    'Centerpoint',
    maxPrice,
    selectors
  );

  await delay(PAGE_LOAD_DELAY); // Delay before next request
  return products;
}

/**
 * Scrape women's accessories from Centerpoint
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Array of product objects
 */
async function scrapeCentrepointAccessories(maxPrice = Infinity) {
  console.log('👜 Scraping Centerpoint Accessories...');

  // NOTE: These selectors may need adjustment after inspecting the actual page
  const selectors = {
    productContainer: '.product-tile, .product-item, .product-card, .product, [data-product-id]',
    name: '.product-name, .product-title, .name, h2, h3',
    price: '.price, .product-price, .sale-price, [class*="price"]',
    link: 'a',
    image: 'img'
  };

  const products = await scrapePage(
    URLS.centerpoint.accessories,
    'Centerpoint',
    maxPrice,
    selectors
  );

  await delay(PAGE_LOAD_DELAY); // Delay before next request
  return products;
}

// ==============================================================================
// COMBINED SCRAPER
// ==============================================================================

/**
 * Scrape all sources sequentially (to avoid overwhelming the servers)
 * @param {number} maxPrice - Maximum price filter (in AED)
 * @returns {Promise<Array>} - Combined array of all products
 */
async function scrapeAll(maxPrice = Infinity) {
  console.log('\n🚀 Starting scrape of all sources...');
  console.log(`💰 Max price filter: ${maxPrice} AED\n`);

  try {
    // Run scrapers sequentially with delays to avoid rate limiting
    // (Puppeteer already uses significant resources, so parallel might be too aggressive)
    const maxClothing = await scrapeMaxFashionClothing(maxPrice);
    const maxAccessories = await scrapeMaxFashionAccessories(maxPrice);
    const centreClothing = await scrapeCentrepointClothing(maxPrice);
    const centreShoes = await scrapeCentrepointShoes(maxPrice);
    const centreAccessories = await scrapeCentrepointAccessories(maxPrice);

    // Combine all results
    const allProducts = [
      ...maxClothing,
      ...maxAccessories,
      ...centreClothing,
      ...centreShoes,
      ...centreAccessories
    ];

    console.log('\n✅ Scraping complete!');
    console.log(`📦 Total products found: ${allProducts.length}`);

    return allProducts;

  } catch (error) {
    console.error('❌ Error in scrapeAll:', error.message);
    return [];
  }
}

// ==============================================================================
// TEST FUNCTION
// ==============================================================================

/**
 * Test function to verify scraper functionality
 * Scrapes all sources with a 500 AED budget and displays sample results
 */
async function testScraper() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING PUPPETEER SCRAPER WITH 500 AED BUDGET');
  console.log('='.repeat(70) + '\n');

  try {
    // Scrape all products with 500 AED max price
    const allProducts = await scrapeAll(500);

    // Group products by brand
    const maxFashionProducts = allProducts.filter(p => p.brand === 'Max Fashion');
    const centrepointProducts = allProducts.filter(p => p.brand === 'Centerpoint');

    // Group products by category
    const byCategory = allProducts.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1;
      return acc;
    }, {});

    // Display summary statistics
    console.log('\n📊 SUMMARY STATISTICS');
    console.log('─'.repeat(70));
    console.log(`Total products found: ${allProducts.length}`);
    console.log(`\nBy Brand:`);
    console.log(`  • Max Fashion: ${maxFashionProducts.length} products`);
    console.log(`  • Centerpoint: ${centrepointProducts.length} products`);
    console.log(`\nBy Category:`);
    Object.entries(byCategory).forEach(([category, count]) => {
      console.log(`  • ${category}: ${count} products`);
    });

    // Display sample products from each source
    console.log('\n\n📸 SAMPLE PRODUCTS');
    console.log('─'.repeat(70));

    // Max Fashion samples
    if (maxFashionProducts.length > 0) {
      console.log('\n🛍️  MAX FASHION (First 2 products):');
      maxFashionProducts.slice(0, 2).forEach((product, index) => {
        console.log(`\n  ${index + 1}. ${product.name}`);
        console.log(`     Category: ${product.category}`);
        console.log(`     Price: ${product.price} ${product.currency}`);
        console.log(`     URL: ${product.url}`);
        console.log(`     Image: ${product.image.substring(0, 60)}...`);
      });
    } else {
      console.log('\n🛍️  MAX FASHION: No products found');
      console.log('     ⚠️  CSS selectors may need adjustment. Inspect the page HTML.');
    }

    // Centerpoint samples
    if (centrepointProducts.length > 0) {
      console.log('\n🏬 CENTERPOINT (First 2 products):');
      centrepointProducts.slice(0, 2).forEach((product, index) => {
        console.log(`\n  ${index + 1}. ${product.name}`);
        console.log(`     Category: ${product.category}`);
        console.log(`     Price: ${product.price} ${product.currency}`);
        console.log(`     URL: ${product.url}`);
        console.log(`     Image: ${product.image.substring(0, 60)}...`);
      });
    } else {
      console.log('\n🏬 CENTERPOINT: No products found');
      console.log('     ⚠️  CSS selectors may need adjustment. Inspect the page HTML.');
    }

    // Final summary
    console.log('\n' + '='.repeat(70));
    if (allProducts.length === 0) {
      console.log('⚠️  WARNING: No products were scraped!');
      console.log('⚠️  The CSS selectors likely need adjustment.');
      console.log('\n📝 NEXT STEPS:');
      console.log('   1. Open the target URLs in Chrome');
      console.log('   2. Right-click on a product and select "Inspect"');
      console.log('   3. Find the correct CSS selectors for:');
      console.log('      - Product container (e.g., .product-card)');
      console.log('      - Product name');
      console.log('      - Price');
      console.log('      - Link');
      console.log('      - Image');
      console.log('   4. Update the selectors in the scraper functions');
    } else {
      console.log(`✅ Test complete! Successfully scraped ${allProducts.length} products.`);
    }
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
  scrapeMaxFashionClothing,
  scrapeMaxFashionAccessories,
  scrapeCentrepointClothing,
  scrapeCentrepointShoes,
  scrapeCentrepointAccessories,
  scrapeAll,
  testScraper
};

// ==============================================================================
// RUN TEST IF EXECUTED DIRECTLY
// ==============================================================================

// If this file is run directly (not imported), run the test function
if (require.main === module) {
  testScraper();
}
