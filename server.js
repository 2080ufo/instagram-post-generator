import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3007;

// Clawdbot Gateway config
const GATEWAY_URL = 'http://localhost:18789/v1/chat/completions';
const GATEWAY_TOKEN = '7423b65743fb1cd4be2417db6a8abf18eb606f3a281ec2ca';
const MODEL = 'anthropic/claude-sonnet-4-5';

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// Instagram marketing system prompt
const SYSTEM_PROMPT = `You are an expert Instagram marketing specialist and copywriter. Your job is to create highly engaging, SEO-optimized Instagram posts that drive engagement and conversions.

Follow these Instagram best practices:
1. HOOK: Start with a scroll-stopping first line (question, bold statement, or emotional trigger)
2. BODY: Provide value - benefits, transformation, or educational content
3. CTA: Clear call-to-action (link in bio, save, share, comment)
4. Keep captions 138-300 characters for optimal engagement
5. Write conversationally, like talking to a friend
6. Use 1-3 emojis maximum, strategically placed
7. Include engagement triggers (questions, polls, tag prompts)

For hashtags:
- Provide exactly 30 hashtags
- Mix: 5 niche/branded, 15 trend/moderate, 10 broad/reach
- No hashtags in the main caption - separate them

Content templates you can use:
- Problem-Solution: "Tired of [problem]? Here's the fix..."
- Transformation: "Before vs After..."
- Social Proof: "★★★★★ What our clients say..."
- Educational: "5 things you didn't know about..."
- Urgency: "Limited time / Only X left..."

Always output in this exact JSON format:
{
  "hook": "The attention-grabbing first line",
  "body": "The main caption body with value proposition",
  "cta": "Clear call to action",
  "engagementTrigger": "Question or prompt for comments",
  "hashtags": {
    "niche": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
    "trend": ["#tag1", ... 15 tags],
    "broad": ["#tag1", ... 10 tags]
  },
  "bestTime": "Suggested posting time",
  "visualSuggestion": "Brief description of ideal image/video"
}`;

// Generate post using Claude via Clawdbot Gateway
async function generateWithClaude(topic, postType, template) {
  const userPrompt = `Create an Instagram ${postType} about: "${topic}"

Use the ${template} content style.

Requirements:
- Make it authentic and engaging, not salesy
- Target audience: people interested in ${topic}
- Optimize for saves and shares
- Include a strong hook that stops the scroll

Return ONLY valid JSON, no markdown or explanation.`;

  try {
    const response = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEWAY_TOKEN}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 2000,
        temperature: 0.8
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gateway error:', response.status, errorText);
      throw new Error(`Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in response');
    }

    // Parse JSON from response (handle potential markdown wrapping)
    let jsonStr = content;
    if (content.includes('```json')) {
      jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (content.includes('```')) {
      jsonStr = content.replace(/```\n?/g, '');
    }
    
    const parsed = JSON.parse(jsonStr.trim());
    
    // Build full caption
    const fullCaption = `${parsed.hook}\n\n${parsed.body}\n\n${parsed.cta}\n\n${parsed.engagementTrigger}`;
    
    return {
      ...parsed,
      fullCaption,
      captionLength: fullCaption.length,
      hashtags: {
        ...parsed.hashtags,
        all: [
          ...(parsed.hashtags.niche || []),
          ...(parsed.hashtags.trend || []),
          ...(parsed.hashtags.broad || [])
        ]
      },
      postType,
      template,
      model: MODEL,
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Claude generation error:', error);
    throw error;
  }
}

// Fallback template-based generation
function generateFallback(topic, postType, template) {
  const templates = {
    'problem-solution': {
      hook: `Tired of struggling with ${topic}? 😤`,
      body: `Here's the game-changer you've been waiting for.\n\n${topic} doesn't have to be complicated. With the right approach, you can:\n\n✓ Save time\n✓ Get better results\n✓ Feel confident`,
      cta: `Ready to transform your ${topic.toLowerCase()}? Link in bio 👆`,
      engagementTrigger: "What's your biggest challenge? Tell me in the comments! 👇"
    },
    'transformation': {
      hook: `The ${topic} transformation you NEED to see 👀`,
      body: `Before: Frustrated, confused, overwhelmed\nAfter: Confident, clear, successful\n\nThis is what happens when you embrace ${topic.toLowerCase()}.`,
      cta: 'Your transformation starts here → Link in bio',
      engagementTrigger: "Drop a 🙌 if you're ready for change!"
    },
    'social-proof': {
      hook: `⭐⭐⭐⭐⭐ "${topic} changed everything for me!"`,
      body: `Join 1,000+ happy customers who discovered the power of ${topic}.\n\nWhat they love:\n✓ Real results\n✓ Easy process\n✓ Amazing support`,
      cta: 'Try it risk-free → link in bio',
      engagementTrigger: 'Have you tried it? Share your experience! 💬'
    },
    'educational': {
      hook: `5 things you didn't know about ${topic} 🧠`,
      body: `1️⃣ It's not just a trend—it's a game-changer\n2️⃣ Most people start too late\n3️⃣ The ROI is incredible\n4️⃣ Experts swear by it\n5️⃣ It works for beginners AND pros`,
      cta: 'Save this post + follow for more 💡',
      engagementTrigger: 'Which one surprised you most? Comment below! 👇'
    },
    'limited-time': {
      hook: `🚨 This won't last long...`,
      body: `${topic} is here and it's unlike anything you've seen.\n\nBut here's the thing: spots are limited.\n\nWe've already seen amazing results from early adopters.`,
      cta: "Don't miss out → link in bio (before it's gone)",
      engagementTrigger: 'Tag someone who needs to see this! 👯'
    }
  };

  const selected = templates[template] || templates['problem-solution'];
  
  const hashtags = {
    niche: [`#${topic.replace(/\s+/g, '').toLowerCase()}`, '#niche', '#expert', '#professional', '#quality'],
    trend: ['#instagood', '#photooftheday', '#instadaily', '#trending', '#viral', '#explore', '#fyp', '#lifestyle', '#motivation', '#success', '#goals', '#inspiration', '#growth', '#mindset', '#entrepreneurlife'],
    broad: ['#love', '#beautiful', '#happy', '#life', '#follow', '#style', '#photography', '#art', '#nature', '#fashion']
  };

  const fullCaption = `${selected.hook}\n\n${selected.body}\n\n${selected.cta}\n\n${selected.engagementTrigger}`;

  return {
    ...selected,
    fullCaption,
    captionLength: fullCaption.length,
    hashtags: {
      ...hashtags,
      all: [...hashtags.niche, ...hashtags.trend, ...hashtags.broad]
    },
    bestTime: postType === 'Reel' ? '9 AM, 12 PM, or 7 PM' : '11 AM - 1 PM or 7 PM - 9 PM',
    visualSuggestion: `High-quality image or video showcasing ${topic}`,
    postType,
    template,
    model: 'template-fallback',
    generatedAt: new Date().toISOString()
  };
}

// API endpoint
app.post('/api/generate', async (req, res) => {
  const { topic, postType, template, useAI = true } = req.body;
  
  if (!topic) {
    return res.status(400).json({ error: 'Topic is required' });
  }

  try {
    let result;
    
    if (useAI) {
      try {
        result = await generateWithClaude(topic, postType || 'Feed Post', template || 'problem-solution');
      } catch (aiError) {
        console.log('AI generation failed, using fallback:', aiError.message);
        result = generateFallback(topic, postType || 'Feed Post', template || 'problem-solution');
        result.fallbackUsed = true;
        result.fallbackReason = aiError.message;
      }
    } else {
      result = generateFallback(topic, postType || 'Feed Post', template || 'problem-solution');
    }
    
    res.json(result);
  } catch (error) {
    console.error('Generation error:', error);
    res.status(500).json({ error: 'Failed to generate post', details: error.message });
  }
});

// Generate evergreen topics
app.post('/api/topics', async (req, res) => {
  const { theme } = req.body;
  
  if (!theme) {
    return res.status(400).json({ error: 'Theme is required' });
  }

  const topicsPrompt = `You are an expert Instagram content strategist. Generate 20 evergreen content topics for the theme: "${theme}"

Requirements:
- Topics should be timeless (not tied to specific dates/events)
- Mix of educational, inspirational, and promotional angles
- Each topic should be specific enough to create a post about
- Include a variety of content types (tips, myths, behind-scenes, client stories, etc.)
- Make them engaging and scroll-stopping

Return ONLY a valid JSON array of 20 objects, each with:
{
  "topic": "The topic title",
  "type": "educational|inspirational|promotional|behind-scenes|tips|myths|faq|story",
  "hook": "A suggested hook for this topic",
  "bestFormat": "Feed Post|Carousel|Reel|Story"
}

No markdown, no explanation - just the JSON array.`;

  try {
    const response = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEWAY_TOKEN}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'user', content: topicsPrompt }
        ],
        max_tokens: 3000,
        temperature: 0.9
      })
    });

    if (!response.ok) {
      throw new Error(`Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in response');
    }

    // Parse JSON from response
    let jsonStr = content;
    if (content.includes('```json')) {
      jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (content.includes('```')) {
      jsonStr = content.replace(/```\n?/g, '');
    }
    
    const topics = JSON.parse(jsonStr.trim());
    
    res.json({
      theme,
      topics,
      generatedAt: new Date().toISOString(),
      model: MODEL
    });

  } catch (error) {
    console.error('Topics generation error:', error);
    res.status(500).json({ error: 'Failed to generate topics', details: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    port: PORT,
    model: MODEL,
    gateway: GATEWAY_URL
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Instagram Post Generator running at http://localhost:${PORT}`);
  console.log(`🤖 Using model: ${MODEL} via Clawdbot Gateway`);
});
