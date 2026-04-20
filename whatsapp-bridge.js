// whatsapp-bridge.js - Direct WhatsApp Integration for Testing
//
// This allows you to test the shopping assistant on real WhatsApp
// without needing OpenClaw platform access.
//
// Uses whatsapp-web.js to connect your WhatsApp account

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const skill = require('./skill');

console.log('\n' + '='.repeat(70));
console.log('🛍️  LANDMARK SHOPPING ASSISTANT - WHATSAPP BRIDGE');
console.log('='.repeat(70) + '\n');

// Initialize WhatsApp client with local authentication
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// Track active conversations to avoid duplicate processing
const processingMessages = new Set();

// QR Code event - scan this with WhatsApp
client.on('qr', (qr) => {
    console.log('📱 SCAN THIS QR CODE WITH YOUR WHATSAPP:\n');
    qrcode.generate(qr, { small: true });
    console.log('\n✓ Open WhatsApp on your phone');
    console.log('✓ Go to Settings → Linked Devices → Link a Device');
    console.log('✓ Scan the QR code above\n');
});

// Authentication success
client.on('authenticated', () => {
    console.log('✅ WhatsApp authenticated successfully!\n');
});

// Ready event - bot is ready to receive messages
client.on('ready', () => {
    console.log('='.repeat(70));
    console.log('✅ SHOPPING ASSISTANT IS LIVE ON WHATSAPP!');
    console.log('='.repeat(70));
    console.log('\n📱 You can now send messages from any WhatsApp chat');
    console.log('💬 Try: "I need a work outfit, budget 600 dirhams"\n');
    console.log('Trigger words:', skill.triggers.join(', '));
    console.log('\nPress Ctrl+C to stop\n');
    console.log('='.repeat(70) + '\n');
});

// Message event - handle incoming messages
client.on('message', async (msg) => {
    try {
        // Ignore if message is from status broadcast
        if (msg.from === 'status@broadcast') {
            return;
        }

        // Ignore own messages
        if (msg.fromMe) {
            return;
        }

        // Avoid duplicate processing
        const messageId = msg.id._serialized;
        if (processingMessages.has(messageId)) {
            return;
        }

        const messageText = msg.body.toLowerCase().trim();

        // Check if message contains any trigger words
        const hasTrigger = skill.triggers.some(trigger =>
            messageText.includes(trigger.toLowerCase())
        );

        // Only process if trigger word found or message is about shopping/clothes
        const isShoppingRelated = messageText.match(/budget|outfit|wear|clothes|dress|shopping|style|fashion|aed|dirham/);

        if (!hasTrigger && !isShoppingRelated) {
            return; // Ignore non-shopping messages
        }

        processingMessages.add(messageId);

        console.log('\n' + '─'.repeat(70));
        console.log(`📱 New Message from: ${msg.from}`);
        console.log(`💬 "${msg.body}"`);
        console.log('─'.repeat(70));

        // Send "typing..." indicator
        await msg.reply('🛍️ Let me find the perfect outfit for you...\n\n⏳ This will take 1-2 minutes as I search live products and curate your personalized look.');

        // Convert WhatsApp message to OpenClaw format
        const openclawMessage = {
            text: msg.body,
            from: msg.from,
            timestamp: new Date().toISOString()
        };

        const openclawContext = {
            user: {
                id: msg.from,
                name: (await msg.getContact()).pushname || 'User'
            },
            platform: 'whatsapp'
        };

        // Call the skill handler
        console.log('🤖 Processing request...\n');
        const response = await skill.handler(openclawMessage, openclawContext);

        // Send response back to WhatsApp
        await msg.reply(response);

        console.log('\n✅ Response sent successfully!\n');
        console.log('─'.repeat(70) + '\n');

        // Remove from processing set
        processingMessages.delete(messageId);

    } catch (error) {
        console.error('\n❌ Error processing message:', error.message);
        console.error(error.stack);

        try {
            await msg.reply('😔 Sorry, something went wrong while processing your request. Please try again or contact support.');
        } catch (replyError) {
            console.error('Failed to send error message:', replyError);
        }

        processingMessages.delete(msg.id._serialized);
    }
});

// Disconnected event
client.on('disconnected', (reason) => {
    console.log('\n⚠️  WhatsApp disconnected:', reason);
    console.log('Attempting to reconnect...\n');
});

// Error handling
client.on('auth_failure', (msg) => {
    console.error('\n❌ Authentication failed:', msg);
    console.log('Please delete the .wwebjs_auth folder and try again.\n');
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n\n📴 Shutting down WhatsApp bridge...');
    await client.destroy();
    console.log('✅ Goodbye!\n');
    process.exit(0);
});

// Initialize the client
console.log('🚀 Initializing WhatsApp client...\n');
client.initialize();
