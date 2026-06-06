'use strict';

const { callClaudeJSON } = require('../config/claude');

const SYSTEM =
  'You are a Chinese learning platform backend. ' +
  'Return ONLY valid JSON, no markdown, no explanation, no preamble.';

/**
 * POST /api/dashboard
 * Returns a personalised dashboard snapshot for the logged-in student.
 * Body: { user: { name: string, cohort: string } }
 */
async function getDashboard(req, res, next) {
  try {
    const { user } = req.body;
    const name = user?.name || 'Student';
    const cohort = user?.cohort || 'HSK 1';

    const prompt = `
Generate a realistic dashboard snapshot for a student named "${name}" in cohort "${cohort}".
Return JSON with EXACTLY these keys:

{
  "hskLevel": "HSK 1" or "HSK 2" or "HSK 3",
  "streakDays": number between 5 and 25,
  "wordsLearned": number between 50 and 350,
  "currentLesson": {
    "number": number,
    "title": string (descriptive lesson title in English),
    "subtitle": string (one sentence describing what the lesson covers),
    "progressPercent": number between 40 and 95
  },
  "todayGoals": [
    { "label": string, "status": "complete" or "in_progress" or "pending", "detail": string },
    { "label": string, "status": "complete" or "in_progress" or "pending", "detail": string },
    { "label": string, "status": "complete" or "in_progress" or "pending", "detail": string }
  ],
  "dailyTip": {
    "chinese": string (a real beginner Chinese phrase, 2–6 characters),
    "pinyin": string (correct pinyin with tone marks),
    "english": string (natural English translation)
  }
}

Rules:
- dailyTip must be a genuine, useful Chinese phrase for beginners.
- Vary the data — do not always return the same values.
- Return ONLY the JSON object, nothing else.
    `.trim();

    const data = await callClaudeJSON(prompt, SYSTEM, 600);
    return res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard };
