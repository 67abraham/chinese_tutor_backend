'use strict';

const { callClaudeJSON } = require('../config/claude');

const SYSTEM =
  'You are a Chinese language curriculum expert. ' +
  'Return ONLY valid JSON arrays, no markdown, no explanation.';

const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

/**
 * POST /api/lessons
 * Returns an AI-generated 8-lesson learning path for the given level.
 * Body: { level: "Beginner" | "Intermediate" | "Advanced" }
 */
async function getLessons(req, res, next) {
  try {
    const { level } = req.body;
    const safeLevel = VALID_LEVELS.includes(level) ? level : 'Beginner';

    const prompt = `
Generate a learning path of exactly 8 lessons for ${safeLevel} Chinese students.

Return a JSON array where each item has these exact keys:
[
  {
    "id": number (1–8),
    "title": string (lesson name in English, e.g. "Greetings"),
    "subtitle": string (one short sentence describing the lesson content),
    "status": "completed" or "current" or "locked",
    "xp": number (only non-zero for completed lessons, between 10 and 40),
    "chineseWord": string (the key Chinese word or phrase for this lesson, 1–4 characters),
    "pinyin": string (pinyin with tone marks for chineseWord)
  }
]

Rules:
- Lessons 1 to 3 must have status "completed" with xp > 0.
- Lesson 4 must have status "current" with xp 0.
- Lessons 5 to 8 must have status "locked" with xp 0.
- Each lesson must have a distinct, educationally meaningful topic.
- For Beginner: focus on greetings, numbers, family, food, colours, time, transport, shopping.
- For Intermediate: focus on travel, work, health, emotions, news, directions, weather, culture.
- For Advanced: focus on business Chinese, literature, politics, idioms, formal writing, debate, media, history.
- Return ONLY the JSON array, nothing else.
    `.trim();

    const data = await callClaudeJSON(prompt, SYSTEM, 700);

    if (!Array.isArray(data)) {
      throw new Error('AI did not return a JSON array for lessons.');
    }

    return res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getLessons };
