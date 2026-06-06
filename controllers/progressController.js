'use strict';

const { callClaudeJSON } = require('../config/claude');

const SYSTEM =
  'You are a Chinese learning analytics engine. ' +
  'Return ONLY valid JSON, no markdown, no explanation.';

/**
 * POST /api/progress
 * Returns AI-generated progress analytics for the logged-in student.
 * Body: { user: { name: string, cohort: string } }
 */
async function getProgress(req, res, next) {
  try {
    const { user } = req.body;
    const name = user?.name || 'Student';
    const cohort = user?.cohort || 'HSK 1';

    const prompt = `
Generate realistic learning progress data for a Chinese language student named "${name}" (cohort: ${cohort}).

Return a JSON object with EXACTLY these keys:

{
  "wordsLearned": number (total vocabulary words learned, between 80 and 400),
  "lessonsCompleted": number (lessons finished, between 3 and 20),
  "studyHours": number (total hours studied, between 10 and 80),
  "currentStreak": number (consecutive study days, between 3 and 30),
  "achievements": [
    { "title": string, "desc": string, "done": boolean }
  ],
  "weeklyActivity": [
    { "day": string (Mon/Tue/Wed/Thu/Fri/Sat/Sun), "minutes": number (0–90) }
  ],
  "activeDays": [number]
}

Rules for achievements:
- Exactly 5 achievements total.
- First 3 must have "done": true, last 2 must have "done": false.
- Titles should be milestone names like "First Step", "Week Warrior", "Vocabulary Builder", "HSK 1 Champion", "Fluent Conversationalist".
- Descriptions should be short and motivating (one sentence).

Rules for weeklyActivity:
- Exactly 7 items, one per day Mon through Sun.
- Days with study: minutes between 15 and 90. Days without study: minutes = 0.
- Make it realistic — not every day has study.

Rules for activeDays:
- Array of integers from 0 to 34 representing active study days in a 5-week calendar grid.
- Include between 12 and 20 active day indices.
- The last index in the array should represent "today".

Return ONLY the JSON object, nothing else.
    `.trim();

    const data = await callClaudeJSON(prompt, SYSTEM, 800);
    return res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getProgress };
