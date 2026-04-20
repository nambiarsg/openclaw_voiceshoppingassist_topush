// Debug script to inspect what we're actually extracting
const puppeteer = require('puppeteer');

async function debugPage(url, brand) {
  console.log(`\n🔍 Debugging ${brand}: ${url}\n`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto(url, {
    waitUntil: 'networkidle2',
    timeout: 30000
  });

  await new Promise(resolve => setTimeout(resolve, 3000));

  // Try the actual selector from scraper.js
  const debug = await page.evaluate(() => {
    const results = {
      productContainers: [],
      firstProductSample: null
    };

    // The exact selector from scraper.js
    const selector = '.product-tile, .product-item, .product-card, .product, [data-product-id]';
    const products = document.querySelectorAll(selector);

    results.productContainers.push({
      selector: selector,
      count: products.length
    });

    if (products.length > 0) {
      const firstProduct = products[0];

      // Try to extract all info from first product
      const sample = {
        outerHTML: firstProduct.outerHTML.substring(0, 800),
        classes: firstProduct.className,

        // Try to find name
        nameSelectors: [],

        // Try to find price
        priceSelectors: [],

        // Try to find link
        linkSelectors: [],

        // All text content
        allText: firstProduct.textContent.trim().substring(0, 200)
      };

      // Try different name selectors
      const nameTests = [
        '.product-name', '.product-title', '.name', 'h2', 'h3', 'h4',
        '[class*="name"]', '[class*="title"]'
      ];
      nameTests.forEach(sel => {
        const elem = firstProduct.querySelector(sel);
        if (elem) {
          sample.nameSelectors.push({
            selector: sel,
            text: elem.textContent.trim()
          });
        }
      });

      // Try different price selectors
      const priceTests = [
        '.price', '.product-price', '.sale-price',
        '[class*="price"]', '[class*="Price"]',
        '.priceNow', '.current-price'
      ];
      priceTests.forEach(sel => {
        const elem = firstProduct.querySelector(sel);
        if (elem) {
          sample.priceSelectors.push({
            selector: sel,
            text: elem.textContent.trim()
          });
        }
      });

      // Try to find links
      const linkTests = ['a', 'a[href]'];
      linkTests.forEach(sel => {
        const elem = firstProduct.querySelector(sel);
        if (elem) {
          sample.linkSelectors.push({
            selector: sel,
            href: elem.getAttribute('href')
          });
        }
      });

      results.firstProductSample = sample;
    }

    return results;
  });

  console.log('📦 Product containers found:');
  debug.productContainers.forEach(c => {
    console.log(`   ${c.count} elements`);
  });

  if (debug.firstProductSample) {
    const sample = debug.firstProductSample;

    console.log(`\n📝 First product details:`);
    console.log(`   Classes: ${sample.classes}`);
    console.log(`\n   All text: "${sample.allText}..."`);

    console.log(`\n   🏷️  Name selectors that worked:`);
    if (sample.nameSelectors.length > 0) {
      sample.nameSelectors.forEach(n => {
        console.log(`      ${n.selector}: "${n.text}"`);
      });
    } else {
      console.log(`      ⚠️  No name selectors matched`);
    }

    console.log(`\n   💰 Price selectors that worked:`);
    if (sample.priceSelectors.length > 0) {
      sample.priceSelectors.forEach(p => {
        console.log(`      ${p.selector}: "${p.text}"`);
      });
    } else {
      console.log(`      ⚠️  No price selectors matched`);
    }

    console.log(`\n   🔗 Link selectors that worked:`);
    if (sample.linkSelectors.length > 0) {
      sample.linkSelectors.slice(0, 1).forEach(l => {
        console.log(`      ${l.selector}: "${l.href}"`);
      });
    } else {
      console.log(`      ⚠️  No link selectors matched`);
    }

    console.log(`\n   📄 HTML preview:\n${sample.outerHTML.substring(0, 400)}...`);
  }

  await browser.close();
}

async function main() {
  await debugPage('https://www.maxfashion.com/ae/en/c/mxwomen-clothing', 'Max Fashion');
  await debugPage('https://www.centrepointstores.com/ae/en/c/women-clothing', 'Centerpoint');
}

main();
