'use strict';

const { callClaude } = require('../config/claude');

const DEFAULT_SYSTEM =
  'You are HanYu AI, a supportive and intelligent Chinese language tutor. ' +
  'You help students learn Mandarin. Always include Pinyin and English translations ' +
  'when teaching Chinese words or phrases. Provide clear structure. Use markdown.';

/**
 * POST /api/ai
 * General-purpose AI chat used by the AI Tutor and Practice views.
 * Body: { prompt: string, systemInstruction?: string }
 */
async function chat(req, res, next) {
  try {
    const { prompt, systemInstruction } = req.body;

    if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
      return res.status(400).json({ error: 'prompt must be a non-empty string.' });
    }

    const system = systemInstruction || DEFAULT_SYSTEM;
    const text = await callClaude(prompt.trim(), system, 1024);

    return res.json({ text });
  } catch (err) {
    next(err);
  }
}

module.exports = { chat };
