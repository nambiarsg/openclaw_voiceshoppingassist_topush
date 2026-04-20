// intent.js - Extracts shopping intent from user messages using Anthropic API
//
// This module:
// - Reads the intent extraction prompt from prompts/intent.txt
// - Takes a user message as input
// - Calls Anthropic Claude API to extract structured intent
// - Returns parsed JSON intent object

require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

// ==============================================================================
// CONFIGURATION
// ==============================================================================

// Initialize Anthropic client with extended timeout
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  timeout: 120000, // 2 minutes
  maxRetries: 2
});

// Default model to use
const MODEL = 'claude-sonnet-4-6';

// ==============================================================================
// HELPER FUNCTIONS
// ==============================================================================

/**
 * Load the intent extraction prompt from file
 * @returns {string} - The prompt template
 */
function loadIntentPrompt() {
  const promptPath = path.join(__dirname, 'prompts', 'intent.txt');
  try {
    return fs.readFileSync(promptPath, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to load intent prompt: ${error.message}`);
  }
}

/**
 * Extract JSON from response that might contain markdown code blocks
 * @param {string} text - Response text
 * @returns {string} - Extracted JSON string
 */
function extractJSON(text) {
  // Remove markdown code blocks if present
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
                   text.match(/```\s*([\s\S]*?)\s*```/);

  if (jsonMatch) {
    return jsonMatch[1].trim();
  }

  // If no code blocks, return as-is
  return text.trim();
}

// ==============================================================================
// MAIN FUNCTION
// ==============================================================================

/**
 * Extract shopping intent from user message using Anthropic API
 * @param {string} userMessage - The customer's message
 * @returns {Promise<Object>} - Parsed intent object
 */
async function extractIntent(userMessage) {
  console.log('🧠 Extracting intent from user message...\n');

  if (!userMessage || typeof userMessage !== 'string') {
    throw new Error('User message must be a non-empty string');
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY not found in environment variables. Please set it in .env file');
  }

  try {
    // Load the intent prompt
    const systemPrompt = loadIntentPrompt();
    console.log('✓ Loaded intent extraction prompt');

    // Call Anthropic API
    console.log('✓ Calling Anthropic API...');
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userMessage
        }
      ]
    });

    // Extract the response text
    const responseText = message.content[0].text;
    console.log('✓ Received response from API\n');

    // Extract and parse JSON
    const jsonText = extractJSON(responseText);
    const intent = JSON.parse(jsonText);

    console.log('✓ Successfully parsed intent\n');
    return intent;

  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse intent JSON: ${error.message}`);
    } else if (error.status === 401) {
      throw new Error('Invalid Anthropic API key. Please check your .env file');
    } else if (error.status === 429) {
      throw new Error('Anthropic API rate limit exceeded. Please try again later');
    } else {
      throw new Error(`Failed to extract intent: ${error.message}`);
    }
  }
}

// ==============================================================================
// TEST FUNCTION
// ==============================================================================

/**
 * Test the intent extraction with sample messages
 */
async function testIntentExtraction() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING INTENT EXTRACTION');
  console.log('='.repeat(70) + '\n');

  const testMessages = [
    "I'm returning to work after maternity leave and need a comfortable outfit for the office. Budget around 500 AED",
    "Need something modest for Eid celebration, around 600 AED",
    "Looking for beach casual wear, nothing too revealing please"
  ];

  for (let i = 0; i < testMessages.length; i++) {
    console.log(`Test ${i + 1}/${testMessages.length}`);
    console.log('─'.repeat(70));
    console.log(`User message: "${testMessages[i]}"\n`);

    try {
      const intent = await extractIntent(testMessages[i]);

      console.log('📋 Extracted Intent:');
      console.log(JSON.stringify(intent, null, 2));
      console.log('\n');

    } catch (error) {
      console.error(`❌ Test ${i + 1} failed:`, error.message);
      console.log('\n');
    }
  }

  console.log('='.repeat(70));
  console.log('✅ Intent extraction tests complete\n');
}

// ==============================================================================
// EXPORTS
// ==============================================================================

module.exports = {
  extractIntent,
  testIntentExtraction
};

// ==============================================================================
// RUN TEST IF EXECUTED DIRECTLY
// ==============================================================================

if (require.main === module) {
  testIntentExtraction().catch(error => {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  });
}
