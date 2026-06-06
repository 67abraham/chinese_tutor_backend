'use strict';

const { callClaudeJSON } = require('../config/claude');

const SYSTEM =
  'You are a Chinese vocabulary expert and native Mandarin speaker. ' +
  'Return ONLY valid JSON arrays, no markdown, no explanation.';

/**
 * POST /api/vocabulary
 * Returns 6 AI-generated vocabulary words for the given category and page.
 * Body: { category: string, page: number, seenWords: string[] }
 *
 * - page: current page number (1, 2, 3 ...) — used to vary the prompt
 * - seenWords: array of Chinese characters already shown — AI avoids repeating them
 */
async function getVocabulary(req, res, next) {
  try {
    const { category, page = 1, seenWords = [] } = req.body;

    if (!category || typeof category !== 'string') {
      return res.status(400).json({ error: 'category must be a non-empty string.' });
    }

    const safeCategory = category.trim();
    const safePage     = Math.max(1, parseInt(page) || 1);

    const avoidClause = seenWords.length > 0
      ? `Do NOT include any of these already-seen words: ${seenWords.join(', ')}.`
      : '';

    // Difficulty hint based on page so each page teaches progressively harder vocab
    const difficulty =
      safePage <= 2 ? 'very common, beginner-friendly (HSK 1–2)' :
      safePage <= 4 ? 'everyday words, intermediate (HSK 3–4)'   :
                      'less common but useful, advanced (HSK 5–6)';

    const prompt = `
Generate exactly 6 Chinese vocabulary words for the category: "${safeCategory}".
This is page ${safePage} of vocabulary for this category.
Difficulty level for this page: ${difficulty}.
${avoidClause}

Return a JSON array where each item has these exact keys:
[
  {
    "char": string (simplified Chinese characters, e.g. "苹果"),
    "pinyin": string (pinyin with correct tone marks, e.g. "píng guǒ"),
    "en": string (English translation, e.g. "Apple"),
    "example": string (a natural Chinese sentence using this word, in simplified Chinese),
    "exampleEn": string (natural English translation of the example sentence),
    "difficulty": "beginner" | "intermediate" | "advanced"
  }
]

Rules:
- All 6 words must be genuinely related to the category "${safeCategory}".
- Words must be DIFFERENT from each other within this response.
- Each example sentence must be natural, simple enough for a learner, and correctly use the word.
- Use simplified Chinese characters throughout.
- Tone marks in pinyin must be accurate.
- Return ONLY the JSON array, nothing else.
    `.trim();

    const data = await callClaudeJSON(prompt, SYSTEM, 900);

    if (!Array.isArray(data)) {
      throw new Error('AI did not return a JSON array for vocabulary.');
    }

    return res.json({ words: data, page: safePage, category: safeCategory });
  } catch (err) {
    next(err);
  }
}

module.exports = { getVocabulary };
