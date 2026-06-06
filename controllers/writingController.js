'use strict';

const fetch = require('node-fetch');

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
  };
}

// ─── GET CHARACTERS ───────────────────────────────────────────────────────────
/**
 * POST /api/writing/characters
 * Returns AI-generated characters to practice for a given level and topic.
 * Body: { level: "beginner"|"intermediate"|"advanced", topic?: string, seenChars?: string[] }
 */
async function getCharacters(req, res, next) {
  try {
    const { level = 'beginner', topic = 'general', seenChars = [] } = req.body;

    const avoidClause = seenChars.length > 0
      ? `Do NOT include any of these already-practiced characters: ${seenChars.join(' ')}.`
      : '';

    const levelMap = {
      beginner:     'HSK 1 (very simple, 1–4 strokes, common everyday characters like 人 口 山 水 火)',
      intermediate: 'HSK 2–3 (moderate complexity, 4–8 strokes, characters used in daily life)',
      advanced:     'HSK 4–6 (complex characters, 8+ strokes, used in literature and formal writing)',
    };

    const prompt = `
Generate exactly 8 Chinese characters to practice writing.
Level: ${levelMap[level] || levelMap.beginner}
Topic/theme: ${topic}
${avoidClause}

Return a JSON array with exactly 8 objects, each with these exact keys:
[
  {
    "char": string (the single Chinese character in simplified form),
    "pinyin": string (pinyin with correct tone marks),
    "meaning": string (English meaning, concise 1–3 words),
    "strokes": number (total stroke count),
    "strokeOrder": string (brief stroke order description, e.g. "horizontal, then vertical"),
    "tip": string (one practical writing tip for this specific character)
  }
]

Rules:
- Each character must be a single character (not a word/phrase).
- Characters must be suitable for handwriting practice.
- strokeOrder must describe the actual correct stroke order.
- tip must be specific to this character's shape or common mistakes.
- Return ONLY the JSON array, nothing else.
    `.trim();

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 1000,
        messages: [
          {
            role: 'system',
            content: 'You are a Chinese calligraphy and handwriting expert. Return ONLY valid JSON arrays, no markdown.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error: ${err}`);
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content ?? '[]';
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const characters = JSON.parse(cleaned);

    if (!Array.isArray(characters)) throw new Error('AI did not return an array.');

    return res.json({ characters, level, topic });
  } catch (err) {
    next(err);
  }
}

// ─── CHECK WRITING ────────────────────────────────────────────────────────────
/**
 * POST /api/writing/check
 * Sends the student's canvas drawing (base64 image) to GPT-4o Vision
 * and gets AI feedback on whether they wrote the character correctly.
 * Body: { imageBase64: string, char: string, pinyin: string, meaning: string, strokes: number }
 */
async function checkWriting(req, res, next) {
  try {
    const { imageBase64, char, pinyin, meaning, strokes } = req.body;

    if (!imageBase64 || !char) {
      return res.status(400).json({ error: 'imageBase64 and char are required.' });
    }

    // Strip data URL prefix if included
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `
You are a friendly Chinese handwriting teacher evaluating a student's practice.

The student was asked to write the Chinese character: "${char}"
- Pinyin: ${pinyin}
- Meaning: ${meaning}  
- Number of strokes: ${strokes}

The image shows their handwriting attempt on a white background with dark ink strokes.

IMPORTANT EVALUATION RULES:
- Be generous and encouraging — this is a learner, not a calligrapher.
- If you can see ANY ink marks that vaguely resemble the structure of "${char}", consider it a valid attempt.
- Only set isCorrect=false if the canvas is truly blank/empty, or the marks look nothing at all like "${char}".
- A rough, imperfect attempt that captures the basic shape should score 50–70.
- A clear recognizable attempt scores 70–85.
- A well-proportioned attempt scores 85–100.
- Characters with few strokes (1–3) are easier to judge — be especially generous.

Return a JSON object with EXACTLY these keys (no extra text, no markdown):
{
  "isCorrect": boolean,
  "score": number between 0 and 100,
  "grade": "excellent" or "good" or "fair" or "try-again",
  "mainFeedback": "1-2 encouraging sentences about what the student did well and what to improve",
  "improvements": ["specific tip 1", "specific tip 2"],
  "strokeFeedback": "one sentence about stroke structure or direction",
  "encouragement": "one short motivating sentence"
}

Grade mapping: score 80-100 = excellent, 60-79 = good, 40-59 = fair, 0-39 = try-again.
If the image appears blank or nearly empty, return score 0, grade "try-again", isCorrect false.
Return ONLY the raw JSON object.
    `.trim();

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 600,
        messages: [
          {
            role: 'system',
            content: 'You are a Chinese handwriting teacher. Evaluate student writing kindly but accurately. Return ONLY valid JSON.',
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Data}`,
                  detail: 'high',
                },
              },
              { type: 'text', text: prompt },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error: ${err}`);
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content ?? '{}';
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const feedback = JSON.parse(cleaned);

    return res.json(feedback);
  } catch (err) {
    next(err);
  }
}

module.exports = { getCharacters, checkWriting };