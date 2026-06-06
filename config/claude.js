'use strict';

const fetch = require('node-fetch');

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const MODEL = 'gpt-4o';

/**
 * Call the OpenAI ChatGPT API.
 * @param {string} prompt      - The user message.
 * @param {string} system      - The system instruction.
 * @param {number} maxTokens   - Max tokens for the response.
 * @returns {Promise<string>}  - The text content from the model.
 */
async function callClaude(prompt, system, maxTokens = 1024) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not set in environment variables.');
  }

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user',   content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API returned ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content ?? '';
  return text;
}

/**
 * Call the AI and parse the response as JSON.
 * Strips markdown code fences if the model wraps output in them.
 * @param {string} prompt
 * @param {string} system
 * @param {number} maxTokens
 * @returns {Promise<any>} - Parsed JSON object or array.
 */
async function callClaudeJSON(prompt, system, maxTokens = 1024) {
  const raw = await callClaude(prompt, system, maxTokens);
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new Error(`AI returned invalid JSON: ${cleaned.slice(0, 200)}`);
  }
}

module.exports = { callClaude, callClaudeJSON };
