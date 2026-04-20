# OpenClaw Voice Shopping Assistant

An AI-powered shopping assistant skill for OpenClaw that helps users discover and curate personalized outfits from Max Fashion and Centerpoint via WhatsApp.

## Overview

This OpenClaw skill combines web scraping, natural language processing, and AI-powered curation to provide personalized fashion recommendations. Users can simply describe what they're looking for in natural language, and the assistant will:

1. Extract shopping intent from the user's message
2. Scrape relevant products from Max Fashion and Centerpoint
3. Curate personalized outfit recommendations
4. Present styled looks with product details and links

## Project Structure

```
openclaw_voiceshoppingassist/
├── skill.js                 # Main OpenClaw skill entry point
├── scraper.js               # Scrapes Max Fashion & Centerpoint
├── intent.js                # Extracts intent from user message
├── curator.js               # Curates outfit from scraped products
├── prompts/
│   ├── intent.txt           # Intent extraction prompt
│   └── curator.txt          # Outfit curation prompt
├── demo/
│   └── index.html           # WhatsApp mockup UI for demo
├── .env.example             # Environment variables template
├── package.json             # Node dependencies
└── README.md                # This file
```

## Features

- Natural language intent extraction
- Real-time product scraping from multiple retailers
- AI-powered outfit curation
- WhatsApp-native experience via OpenClaw
- Budget-aware recommendations
- Style and occasion matching

## Prerequisites

- Node.js 16+ installed
- OpenClaw account and API key
- LLM API key (OpenAI, Anthropic, or compatible)
- WhatsApp Business account connected to OpenClaw

## Installation

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and configure:
   ```bash
   cp .env.example .env
   ```
4. Fill in your API keys and configuration in `.env`

## Configuration

Edit `.env` with your credentials:

- `OPENCLAW_API_KEY`: Your OpenClaw API key
- `LLM_API_KEY`: Your LLM provider API key
- Configure scraping settings and rate limits

See `.env.example` for all available options.

## Usage

### Running the Skill

```bash
npm start
```

### Development

The skill is designed to work with OpenClaw's framework. Ensure your OpenClaw instance is properly configured to route messages to this skill.

### Demo

Open `demo/index.html` in a browser to see a mockup of the WhatsApp interface and example interactions.

## How It Works

1. **Intent Extraction** (`intent.js`): Uses AI to parse user messages and extract shopping intent (gender, category, style, occasion, budget, etc.)

2. **Product Scraping** (`scraper.js`): Searches Max Fashion and Centerpoint websites for products matching the extracted intent

3. **Outfit Curation** (`curator.js`): Uses AI to analyze available products and create personalized outfit recommendations

4. **Response Delivery** (`skill.js`): Formats and sends recommendations back to the user via WhatsApp

## Dependencies

- **axios**: HTTP client for web scraping and API calls
- **cheerio**: HTML parsing for web scraping
- **dotenv**: Environment variable management

## Development Status

This project structure is currently set up with placeholder files. Implementation of core logic is pending.

## Roadmap

- [ ] Implement intent extraction logic
- [ ] Build web scrapers for Max Fashion and Centerpoint
- [ ] Develop outfit curation algorithm
- [ ] Create OpenClaw skill integration
- [ ] Build WhatsApp demo UI
- [ ] Add error handling and logging
- [ ] Implement caching for better performance
- [ ] Add unit tests

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

ISC

## Support

For issues and questions, please open a GitHub issue.
