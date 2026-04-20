#!/usr/bin/env node
// test-telegram.js - Test the shopping assistant skill without Telegram/WhatsApp
//
// This simulates an incoming message and runs it through the skill handler

require('dotenv').config();
const path = require('path');

// Load the skill
const skill = require('./openclaw-skill.js');

console.log('\n' + '='.repeat(70));
console.log('🧪 TESTING LANDMARK SHOPPING ASSISTANT SKILL');
console.log('='.repeat(70) + '\n');

// Simulated message from Telegram/WhatsApp
const testMessage = {
  text: "I need a work outfit after maternity leave, budget 600 AED",
  from: "test-user",
  timestamp: new Date().toISOString()
};

// Simulated context
const testContext = {
  user: {
    id: 'test-user-123',
    name: 'Test User'
  },
  platform: 'telegram'
};

// Collect replies
const replies = [];
const replyFunction = (message) => {
  replies.push(message);
  console.log('\n📤 REPLY #' + replies.length + ':');
  console.log('─'.repeat(70));
  console.log(message);
  console.log('─'.repeat(70));
};

// Empty memory
const memory = {};

async function runTest() {
  try {
    console.log('📱 Test Message:');
    console.log(`"${testMessage.text}"`);
    console.log('');
    console.log('🤖 Running skill handler...\n');

    // Call the skill handler
    await skill.handler({
      message: testMessage,
      reply: replyFunction,
      memory: memory
    });

    console.log('\n' + '='.repeat(70));
    console.log('✅ TEST COMPLETE');
    console.log('='.repeat(70));
    console.log(`\n📊 Total replies sent: ${replies.length}`);

    if (replies.length > 0) {
      console.log('\n📝 All Replies Summary:');
      replies.forEach((reply, index) => {
        console.log(`\nReply ${index + 1}:`);
        console.log(reply.substring(0, 200) + (reply.length > 200 ? '...' : ''));
      });
    }

    console.log('\n💾 Memory State:', JSON.stringify(memory, null, 2));

    console.log('\n✅ Skill is ready for Telegram/WhatsApp integration!');
    console.log('');

  } catch (error) {
    console.error('\n' + '='.repeat(70));
    console.error('❌ TEST FAILED');
    console.error('='.repeat(70));
    console.error('\nError:', error.message);
    console.error('\nStack trace:');
    console.error(error.stack);
    console.error('');
    process.exit(1);
  }
}

// Run the test
runTest().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('\n❌ Test failed:', error.message);
  process.exit(1);
});
