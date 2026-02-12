# Instagram Post Generator 📸

AI-powered Instagram post generator using Claude Sonnet 4.5. Create SEO-optimized, engagement-driven posts in seconds.

![Instagram Post Generator](https://img.shields.io/badge/AI-Claude%20Sonnet%204.5-purple)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

✨ **AI-Powered Content Generation**
- Uses Claude Sonnet 4.5 for intelligent, contextual captions
- Follows Instagram marketing best practices
- SEO-optimized for maximum reach

📝 **Post Generation**
- 5 content templates (Problem-Solution, Transformation, Social Proof, Educational, Urgency)
- 4 post types (Feed Post, Carousel, Story, Reel)
- Hook + Body + CTA structure
- Engagement triggers included

💡 **Topic Ideas**
- Generate 20 evergreen content topics for any niche
- Each topic includes: type, hook, and best format
- Click to use any topic directly

#️⃣ **Smart Hashtags**
- 30 optimized hashtags per post
- Categorized: Niche (5) + Trend (15) + Broad (10)
- One-click copy

## Quick Start

```bash
# Install dependencies
npm install

# Start server
npm start

# Open in browser
open http://localhost:3007
```

## Requirements

- Node.js 18+
- Clawdbot Gateway running (for Claude API access)
- Or: Set `ANTHROPIC_API_KEY` environment variable

## Configuration

The app uses Clawdbot Gateway as a proxy to Claude API:

```javascript
GATEWAY_URL = 'http://localhost:18789/v1/chat/completions'
MODEL = 'anthropic/claude-sonnet-4-5'
```

To use direct API access, modify `server.js` with your Anthropic API key.

## API Endpoints

### Generate Post
```bash
POST /api/generate
{
  "topic": "Maternity Photography",
  "postType": "Feed Post",
  "template": "problem-solution"
}
```

### Generate Topics
```bash
POST /api/topics
{
  "theme": "Family Photography Studio"
}
```

### Health Check
```bash
GET /api/health
```

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** HTML + Tailwind CSS + Vanilla JS
- **AI:** Claude Sonnet 4.5 via Anthropic API

## License

MIT
