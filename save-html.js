// Save HTML to file for inspection (with stealth)
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');

puppeteer.use(StealthPlugin());

async function saveHTML(url, filename) {
  console.log(`Fetching ${url}...`);

  const browser = await puppeteer.launch({
    headless: false, // Non-headless might work better with Cloudflare
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled'
    ]
  });

  const page = await browser.newPage();

  // Set extra stealth properties
  await page.setViewport({ width: 1920, height: 1080 });

  console.log('Loading page...');
  await page.goto(url, {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  console.log('Waiting for Cloudflare challenge to complete...');
  // Wait longer for Cloudflare
  await new Promise(resolve => setTimeout(resolve, 15000));

  const html = await page.content();
  fs.writeFileSync(filename, html);

  console.log(`Saved to ${filename} (${html.length} bytes)`);

  // Check if still Cloudflare
  if (html.includes('Just a moment')) {
    console.log('⚠️  Still showing Cloudflare challenge page');
  } else if (html.includes('product') || html.includes('Product')) {
    console.log('✓ Successfully bypassed Cloudflare! Found product content.');
  }

  console.log(`HTML preview: ${html.substring(0, 300)}...`);

  await browser.close();
}

saveHTML('https://www.maxfashion.com/ae/en/c/mxwomen-clothing', 'maxfashion.html');
