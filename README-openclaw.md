# OpenClaw WhatsApp Integration - Step-by-Step Guide

Complete guide to deploy the Landmark Shopping Assistant on OpenClaw and connect it to WhatsApp.

---

## 📋 Prerequisites

Before starting, ensure you have:

- ✅ OpenClaw account/platform access
- ✅ Anthropic API key (already in `.env`)
- ✅ SerpAPI key (already in `.env`)
- ✅ WhatsApp Business number (or OpenClaw's test number)
- ✅ All dependencies installed (`npm install`)

---

## 🚀 Step 1: Install the Skill in OpenClaw

### Method A: OpenClaw Dashboard (Recommended)

1. **Login to OpenClaw**
   ```
   Navigate to your OpenClaw dashboard
   (e.g., https://openclaw.ai/dashboard or similar)
   ```

2. **Create New Skill**
   - Click "Skills" or "Assistants"
   - Click "Create New Skill" or "Add Skill"
   - Fill in details:
     - **Name**: `landmark-shopping-assistant`
     - **Description**: `Personal shopping assistant for Landmark Group`
     - **Version**: `1.0.0`

3. **Upload Skill Files**

   **Option 1 - Upload ZIP:**
   ```bash
   # Create a ZIP of your project
   zip -r openclaw-skill.zip \
     openclaw-skill.js \
     openclaw.config.js \
     intent.js \
     curator.js \
     serpapi.js \
     prompts/ \
     package.json \
     .env
   ```
   Upload `openclaw-skill.zip` to OpenClaw

   **Option 2 - Copy/Paste:**
   - Copy contents of `openclaw-skill.js`
   - Paste into OpenClaw's code editor
   - Upload dependencies: `intent.js`, `curator.js`, `serpapi.js`
   - Upload prompts folder

4. **Configure Environment Variables**

   In OpenClaw Dashboard → Settings → Environment Variables:
   ```bash
   ANTHROPIC_API_KEY=YOUR_ANTHROPIC_API_KEY_HERE
   SERPAPI_KEY=YOUR_SERPAPI_KEY_HERE
   NODE_ENV=production
   ```

5. **Configure Triggers**

   Set these keywords to activate your skill:
   ```
   shop, outfit, wear, clothes, dress, shoes, style, buy, looking for, shopping, fashion, budget
   ```

6. **Deploy**
   - Click "Deploy" or "Activate"
   - Wait for deployment confirmation

### Method B: OpenClaw CLI

If OpenClaw provides a CLI tool:

```bash
# Install OpenClaw CLI (if available)
npm install -g openclaw-cli

# Login
openclaw login

# Deploy skill
openclaw deploy --config openclaw.config.js

# Check status
openclaw status landmark-shopping-assistant
```

---

## 📱 Step 2: Connect WhatsApp

### Option A: Use OpenClaw's WhatsApp Integration

1. **Navigate to Channels**
   - Go to Dashboard → Channels → WhatsApp
   - Click "Connect WhatsApp"

2. **Choose Connection Method**

   **Method 1 - OpenClaw Provided Number:**
   - Select "Use OpenClaw Number"
   - You'll get a test WhatsApp number
   - Save this number to test

   **Method 2 - Your WhatsApp Business Number:**
   - Select "Connect My Number"
   - Follow WhatsApp Business API setup
   - Verify your business number
   - Link to OpenClaw

3. **Configure Webhook**
   - OpenClaw will auto-configure webhook URL
   - Verify webhook is active (green status)

4. **Test Connection**
   - Send a test message from your phone
   - Check OpenClaw logs for incoming message

### Option B: Manual WhatsApp Business API Setup

If you're setting up WhatsApp Business API manually:

1. **Get WhatsApp Business API Access**
   - Apply at: https://business.whatsapp.com/
   - Or use providers like: Twilio, MessageBird, 360Dialog

2. **Configure Webhook**
   ```
   Webhook URL: https://[your-openclaw-domain]/webhook/whatsapp
   Verify Token: [get from OpenClaw settings]
   ```

3. **Add OpenClaw Credentials**
   ```bash
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   WHATSAPP_BUSINESS_ACCOUNT_ID=your_account_id
   WHATSAPP_ACCESS_TOKEN=your_access_token
   ```

---

## 🧪 Step 3: Test Without WhatsApp First

Before testing on WhatsApp, verify the skill works locally:

```bash
# Test the skill handler directly
npm run test:skill
```

**What this does:**
- Simulates incoming message: "I need a work outfit after maternity leave, budget 600 AED"
- Extracts intent
- Fetches live products from SerpAPI
- Curates outfit with Anthropic
- Prints formatted WhatsApp response

**Expected output:**
```
🛍️  OpenClaw Shopping Assistant activated
──────────────────────────────────────────────────────────────────────
User message: "I need a work outfit after maternity leave, budget 600 AED"

Step 1: Extracting intent...
✓ Intent: work, Budget: AED 600

Step 2: Fetching live products from Google Shopping...
✓ Found 142 products within budget

Step 3: Curating outfit with Anthropic AI...
✓ Outfit curated: Professional Comfort

👗 *Your Landmark Look*

👚 *TOP — Max Fashion*
Relaxed Linen Blazer — AED 149
🔗 maxfashion.com/...
_Perfect for postpartum comfort_

...
```

---

## 💬 Step 4: Test on Real WhatsApp

Once deployed and connected:

### Test Message 1: Basic Request
```
Hi! I need a work outfit for next week, budget 600 dirhams
```

**Expected Response:**
```
🛍️ Let me find the perfect outfit for you...

⏳ This will take 1-2 minutes...

👗 *Your Landmark Look*

👚 *TOP — Max Fashion*
[Product details]

👖 *BOTTOM — Centerpoint*
[Product details]

👟 *SHOES — Centerpoint*
[Product details]

💰 *Total: AED 576 / 600 AED budget* ✅

✨ *Stylist's Note:*
[Personalized note]

_Reply *'different style'* or *'more budget'* to refine_
```

### Test Message 2: Trigger Word
```
shop
```

or

```
I want to go shopping
```

### Test Message 3: Specific Occasion
```
Looking for something casual for weekend, around 400 AED
```

### Test Message 4: Different Style
After getting a response, reply:
```
different style
```

---

## 🎯 What to Say to Trigger the Assistant

The assistant activates when your message contains ANY of these keywords:

- `shop`
- `outfit`
- `wear`
- `clothes`
- `dress`
- `shoes`
- `style`
- `buy`
- `looking for`
- `shopping`
- `fashion`
- `budget`

**Examples:**
- ✅ "I need **clothes** for work"
- ✅ "Want to go **shopping** for a **dress**"
- ✅ "What **outfit** should I **wear** to a wedding?"
- ✅ "**Looking for** casual **style**, **budget** 500 AED"

---

## 📊 Monitoring & Debugging

### Check OpenClaw Logs

**In Dashboard:**
1. Go to Logs or Console
2. Filter by skill: `landmark-shopping-assistant`
3. Look for:
   - ✅ "Shopping Assistant activated"
   - ✅ "Intent extracted"
   - ✅ "Products found"
   - ✅ "Outfit curated"
   - ❌ Error messages

### Common Issues

**Issue 1: "Skill not responding"**
```
✅ Check skill is deployed and active
✅ Verify environment variables are set
✅ Check WhatsApp webhook is connected
✅ Trigger words are in your message
```

**Issue 2: "Timeout after 1-2 minutes"**
```
✅ Normal! SerpAPI + Anthropic can take time
✅ Check API credits haven't run out
✅ Verify internet connectivity
```

**Issue 3: "No products found"**
```
✅ Check SerpAPI key and credits
✅ Try lower budget (under 500 AED)
✅ Check if Google Shopping is accessible
```

**Issue 4: "API Error"**
```
✅ Verify Anthropic API key is valid
✅ Check API credits/limits
✅ Try again (API may have temporary issues)
```

### Test Individual Components

```bash
# Test SerpAPI connection
npm run test:serpapi

# Test intent extraction
npm run test:intent

# Test full skill locally
npm run test:skill

# Run demo UI (for visual testing)
npm run demo
```

---

## 💰 Usage Costs

### Per Outfit Request:

**SerpAPI:**
- 7 searches (one per category)
- Free plan: 100 searches/month = ~14 outfit requests
- Paid: $50/month for 5,000 searches

**Anthropic API:**
- 2 API calls per outfit (intent + curation)
- ~$0.05-0.10 per outfit
- 1000 outfits/month ≈ $50-100

**WhatsApp Business API:**
- Free: First 1,000 conversations/month
- Paid: $0.0042 per conversation (UAE)

**Total per outfit:** $0.05 - $0.15 (depending on volume)

---

## 🔄 Updating the Skill

To update the skill with new features:

1. **Make changes locally**
   ```bash
   # Edit openclaw-skill.js or related files
   nano openclaw-skill.js
   ```

2. **Test locally first**
   ```bash
   npm run test:skill
   ```

3. **Redeploy to OpenClaw**
   - Upload updated files to dashboard
   - Or use CLI: `openclaw deploy --update`

4. **Test on WhatsApp**
   - Send test message
   - Verify changes work

---

## 📞 Support & Resources

- **OpenClaw Docs**: Check your OpenClaw platform documentation
- **WhatsApp Business**: https://business.whatsapp.com/
- **Anthropic API**: https://docs.anthropic.com/
- **SerpAPI**: https://serpapi.com/docs

---

## ✅ Checklist

Before going live:

- [ ] Skill deployed to OpenClaw
- [ ] Environment variables configured
- [ ] WhatsApp connected and webhook active
- [ ] Tested with `npm run test:skill`
- [ ] Tested on real WhatsApp
- [ ] Monitored logs for errors
- [ ] API credits topped up
- [ ] Rate limiting configured

---

## 🎉 You're Live!

Your Landmark Shopping Assistant is now live on WhatsApp!

**Share your WhatsApp number** and let users discover personalized outfits from Max Fashion and Centerpoint! 🛍️

**Sample marketing message:**
```
🎉 Try our AI Shopping Assistant!

Send "shop" to [Your WhatsApp Number]

Get personalized outfit recommendations from:
👗 Max Fashion
👠 Centerpoint

Real products • Real prices • Real style
```
