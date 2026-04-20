# OpenClaw WhatsApp Deployment Guide

This guide will help you deploy the Landmark Shopping Assistant to OpenClaw for real WhatsApp integration.

## 📋 Prerequisites

- OpenClaw account (sign up at your OpenClaw platform)
- WhatsApp Business API access or OpenClaw's WhatsApp integration
- Anthropic API key (you already have this)
- SerpAPI key (you already have this)

## 🚀 Deployment Options

### Option 1: OpenClaw Cloud Platform (Recommended)

If OpenClaw provides a hosted platform:

1. **Login to OpenClaw Dashboard**
   ```
   https://[your-openclaw-platform]/dashboard
   ```

2. **Create New Skill**
   - Navigate to "Skills" or "Bots"
   - Click "Create New Skill"
   - Skill Name: `landmark-shopping-assistant`
   - Description: `Personal shopping assistant for Landmark Group (Max Fashion & Centerpoint)`

3. **Upload Your Code**

   **Method A: Upload as ZIP**
   ```bash
   # Create deployment package
   npm run package

   # This creates: openclaw-shopping-assistant.zip
   # Upload this file to OpenClaw dashboard
   ```

   **Method B: Git Repository**
   ```bash
   # If OpenClaw supports Git deployment
   git init
   git add .
   git commit -m "Initial commit"
   git remote add openclaw [your-openclaw-git-url]
   git push openclaw main
   ```

   **Method C: Copy/Paste Code**
   - Main entry: `skill.js`
   - Dependencies: `intent.js`, `curator.js`, `serpapi.js`
   - Prompts: `prompts/intent.txt`, `prompts/curator.txt`

4. **Configure Environment Variables**

   In OpenClaw Dashboard → Settings → Environment Variables:
   ```
   ANTHROPIC_API_KEY=sk-ant-api03-...
   SERPAPI_KEY=YOUR_SERPAPI_KEY_HERE
   NODE_ENV=production
   ```

5. **Configure Skill Triggers**

   Keywords that activate your skill:
   - `shop`
   - `outfit`
   - `wear`
   - `shopping`
   - `clothes`
   - `style`
   - `dress`
   - `fashion`

6. **Connect WhatsApp**
   - Navigate to "Channels" → "WhatsApp"
   - Connect your WhatsApp Business number
   - Or use OpenClaw's provided test number

7. **Deploy & Test**
   - Click "Deploy" or "Activate"
   - Send a test message from WhatsApp
   - Monitor logs in OpenClaw dashboard

---

### Option 2: Self-Hosted OpenClaw

If you're running OpenClaw on your own server:

1. **Install OpenClaw Runtime**
   ```bash
   npm install -g openclaw-cli
   # or follow your OpenClaw installation guide
   ```

2. **Deploy Skill**
   ```bash
   cd /Users/ammu/Documents/50\ AI\ Agents/openclaw_voiceshoppingassist

   # Deploy to OpenClaw
   openclaw deploy --skill skill.js
   ```

3. **Configure WhatsApp Business API**

   You'll need:
   - WhatsApp Business API credentials
   - Webhook URL for incoming messages
   - Phone number verification

4. **Start OpenClaw Server**
   ```bash
   openclaw start --port 3000
   ```

---

### Option 3: Manual WhatsApp Integration (No OpenClaw Platform)

If you're integrating directly with WhatsApp Business API:

1. **Install WhatsApp Business API SDK**
   ```bash
   npm install whatsapp-web.js
   # or
   npm install @green-api/whatsapp-api-client
   ```

2. **Create WhatsApp Bridge** (`whatsapp-bridge.js`)
   ```javascript
   const { Client } = require('whatsapp-web.js');
   const { handler } = require('./skill');

   const client = new Client();

   client.on('qr', (qr) => {
       console.log('QR Code:', qr);
       // Scan this QR code with WhatsApp
   });

   client.on('ready', () => {
       console.log('WhatsApp Client is ready!');
   });

   client.on('message', async (msg) => {
       // Convert WhatsApp message to OpenClaw format
       const openclawMessage = {
           text: msg.body,
           from: msg.from,
           timestamp: msg.timestamp
       };

       const openclawContext = {
           user: { id: msg.from },
           platform: 'whatsapp'
       };

       // Call your skill handler
       const response = await handler(openclawMessage, openclawContext);

       // Send response back
       await msg.reply(response);
   });

   client.initialize();
   ```

3. **Run WhatsApp Bridge**
   ```bash
   node whatsapp-bridge.js
   ```

4. **Scan QR Code**
   - QR code will appear in terminal
   - Scan with WhatsApp on your phone
   - Bot is now connected!

---

## 📱 Testing on Real WhatsApp

Once deployed, test with these messages:

### Test Message 1: Work Outfit
```
Hi! I need a professional outfit for work next week, budget 600 dirhams
```

**Expected Response:**
- Curated outfit with top, bottom, shoes
- Total price within budget
- Links to real products
- Product images
- Styling notes

### Test Message 2: Casual Weekend
```
Looking for something casual for weekend, around 400 AED
```

### Test Message 3: Special Occasion
```
Need an elegant dress for evening event, budget 800 dirhams
```

### Test Message 4: Trigger Words
```
shop
```
or
```
I want to go shopping for clothes
```

---

## 🔍 Monitoring & Debugging

### Check Logs

**OpenClaw Dashboard:**
- Navigate to Logs section
- Filter by skill name
- Look for errors or warnings

**Self-Hosted:**
```bash
tail -f /var/log/openclaw/skills.log
```

### Common Issues

**Issue 1: "Skill not responding"**
- ✅ Check environment variables are set
- ✅ Verify API keys are valid
- ✅ Check skill is deployed and active

**Issue 2: "Timeout errors"**
- ✅ SerpAPI can take 30-60 seconds to fetch products
- ✅ Anthropic API needs time for outfit curation
- ✅ Total time: 1-2 minutes per request

**Issue 3: "No products found"**
- ✅ Check SerpAPI credit balance
- ✅ Verify internet connectivity
- ✅ Try lower budget (under 500 AED)

**Issue 4: "Invalid response format"**
- ✅ Check skill.js returns plain text string
- ✅ Verify message formatting is correct
- ✅ Check for special characters in response

---

## 📊 Usage & Limits

### SerpAPI Limits
- **Free Plan**: 100 searches/month
- **Each outfit request**: 7 searches (one per category)
- **Max requests with free plan**: ~14 outfit requests/month
- **Paid Plan**: $50/month for 5,000 searches

### Anthropic API Costs
- **Model**: Claude Sonnet 4.6
- **Per outfit**: ~2 API calls (intent + curation)
- **Estimated cost**: $0.05 - $0.10 per outfit
- **Monthly estimate**: 1000 outfits = $50-100

### WhatsApp Business API
- **Meta (Official)**: Free for first 1,000 conversations/month
- **After 1,000**: $0.0042 per conversation (UAE)

---

## 🎯 Next Steps

1. **Deploy to OpenClaw** using one of the methods above
2. **Connect WhatsApp Business number**
3. **Test with sample messages**
4. **Share WhatsApp number** with users
5. **Monitor usage & costs**
6. **Scale as needed**

---

## 📞 Support

- OpenClaw Documentation: Check your OpenClaw platform docs
- WhatsApp Business API: https://business.whatsapp.com/
- Anthropic API: https://docs.anthropic.com/
- SerpAPI: https://serpapi.com/docs

---

## 🎉 You're Ready!

Your shopping assistant is now production-ready with:
- ✅ Real-time Google Shopping product search
- ✅ AI-powered outfit curation
- ✅ WhatsApp integration
- ✅ Budget filtering
- ✅ Personalized recommendations
- ✅ Error handling

**Start testing on WhatsApp!** 🚀
