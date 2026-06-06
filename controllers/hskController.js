'use strict';

const { callClaudeJSON } = require('../config/claude');

const SYSTEM =
  'You are a certified HSK exam expert and Chinese language teacher. ' +
  'Return ONLY valid JSON arrays, no markdown, no explanation.';

const VALID_LEVELS = ['1', '2', '3', '4', '5', '6'];

/**
 * POST /api/hsk-quiz
 * Returns 5 AI-generated multiple-choice HSK questions for the given level.
 * Body: { level: "1" | "2" | "3" | "4" | "5" | "6" }
 */
async function getHSKQuiz(req, res, next) {
  try {
    const { level } = req.body;
    const safeLevel = VALID_LEVELS.includes(String(level)) ? String(level) : '1';

    const levelDescriptions = {
      '1': 'basic survival Chinese (150 words), greetings, numbers, simple phrases',
      '2': 'elementary Chinese (300 words), daily routines, simple conversations',
      '3': 'intermediate Chinese (600 words), familiar topics, straightforward communication',
      '4': 'upper-intermediate (1200 words), wide range of topics, fluent communication',
      '5': 'advanced Chinese (2500 words), newspapers, films, speeches',
      '6': 'proficient Chinese (5000+ words), any written/spoken information',
    };

    const description = levelDescriptions[safeLevel];

    const prompt = `
Generate exactly 5 multiple-choice HSK ${safeLevel} exam questions.
HSK ${safeLevel} covers: ${description}.

Return a JSON array where each item has these exact keys:
[
  {
    "id": number (1–5),
    "question": string (the question text, may include Chinese characters),
    "options": [string, string, string, string] (exactly 4 options),
    "correctAnswer": string (must EXACTLY match one of the 4 options, character for character),
    "explanation": string (clear explanation of why the answer is correct, in English)
  }
]

Rules:
- Mix different question types: vocabulary matching, fill-in-the-blank, reading comprehension, grammar.
- Questions must be appropriate for HSK ${safeLevel} difficulty.
- correctAnswer must be a byte-for-byte copy of one of the options strings — no paraphrasing.
- All 4 options must be plausible; wrong options should be common mistakes.
- Return ONLY the JSON array, nothing else.
    `.trim();

    const data = await callClaudeJSON(prompt, SYSTEM, 900);

    if (!Array.isArray(data)) {
      throw new Error('AI did not return a JSON array for quiz questions.');
    }

    // Safety check: ensure correctAnswer matches an option in each question
    for (const q of data) {
      if (!q.options.includes(q.correctAnswer)) {
        // Try to fuzzy-fix: pick the closest option
        const match = q.options.find(
          (o) => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
        );
        if (match) {
          q.correctAnswer = match;
        } else {
          // Default to first option to avoid broken quiz
          q.correctAnswer = q.options[0];
        }
      }
    }

    return res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getHSKQuiz };
