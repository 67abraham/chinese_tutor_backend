'use strict';

/**
 * MandarinPulse API smoke tests.
 * Run with: node tests/api.test.js
 *
 * Requires the server to be running on PORT 3001 (or process.env.PORT).
 * Requires OPENAI_API_KEY to be set.
 */

const http = require('http');

const BASE = `http://localhost:${process.env.PORT || 3001}`;
let passed = 0;
let failed = 0;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function post(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const url = new URL(path, BASE);

    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE}${path}`, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    }).on('error', reject);
  });
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗  ${name}`);
    console.error(`     ${err.message}`);
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

// ─── Tests ────────────────────────────────────────────────────────────────────

async function run() {
  console.log('\n  MandarinPulse API — smoke tests\n');

  await test('GET /api/health returns 200 and status ok', async () => {
    const r = await get('/api/health');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.status === 'ok', `Expected status "ok", got "${r.body.status}"`);
  });

  await test('POST /api/dashboard returns valid shape', async () => {
    const r = await post('/api/dashboard', { user: { name: 'Test Student', cohort: 'HSK 1' } });
    assert(r.status === 200, `Expected 200, got ${r.status}: ${JSON.stringify(r.body)}`);
    assert(r.body.hskLevel, 'Missing hskLevel');
    assert(typeof r.body.streakDays === 'number', 'streakDays must be a number');
    assert(typeof r.body.wordsLearned === 'number', 'wordsLearned must be a number');
    assert(r.body.dailyTip?.chinese, 'Missing dailyTip.chinese');
    assert(Array.isArray(r.body.todayGoals), 'todayGoals must be an array');
  });

  await test('POST /api/lessons returns array of 8 lessons', async () => {
    const r = await post('/api/lessons', { level: 'Beginner' });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body), 'Expected array');
    assert(r.body.length === 8, `Expected 8 lessons, got ${r.body.length}`);
    assert(r.body[0].title, 'First lesson missing title');
    assert(r.body[0].chineseWord, 'First lesson missing chineseWord');
  });

  await test('POST /api/vocabulary returns 6 words', async () => {
    const r = await post('/api/vocabulary', { category: 'Food' });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body), 'Expected array');
    assert(r.body.length === 6, `Expected 6 words, got ${r.body.length}`);
    assert(r.body[0].char, 'Missing char');
    assert(r.body[0].pinyin, 'Missing pinyin');
    assert(r.body[0].example, 'Missing example');
  });

  await test('POST /api/hsk-quiz returns 5 questions with valid correctAnswer', async () => {
    const r = await post('/api/hsk-quiz', { level: '1' });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body), 'Expected array');
    assert(r.body.length === 5, `Expected 5 questions, got ${r.body.length}`);
    for (const q of r.body) {
      assert(Array.isArray(q.options) && q.options.length === 4, `Question ${q.id} must have 4 options`);
      assert(q.options.includes(q.correctAnswer), `Question ${q.id}: correctAnswer not in options`);
    }
  });

  await test('POST /api/progress returns valid progress shape', async () => {
    const r = await post('/api/progress', { user: { name: 'Test', cohort: 'Beginner' } });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(typeof r.body.wordsLearned === 'number', 'Missing wordsLearned');
    assert(Array.isArray(r.body.achievements), 'Missing achievements');
    assert(r.body.achievements.length === 5, 'Expected 5 achievements');
    assert(Array.isArray(r.body.weeklyActivity), 'Missing weeklyActivity');
    assert(r.body.weeklyActivity.length === 7, 'weeklyActivity must have 7 days');
    assert(Array.isArray(r.body.activeDays), 'Missing activeDays');
  });

  await test('POST /api/ai returns text response', async () => {
    const r = await post('/api/ai', {
      prompt: 'How do I say "hello" in Chinese?',
      systemInstruction: 'You are a Chinese tutor. Keep replies short.',
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(typeof r.body.text === 'string' && r.body.text.length > 0, 'Expected non-empty text');
  });

  await test('POST /api/vocabulary with missing category returns 400', async () => {
    const r = await post('/api/vocabulary', {});
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    assert(r.body.error, 'Expected error message');
  });

  // ─── Summary ────────────────────────────────────────────────────────────────
  console.log('');
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log('');

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('\n  Fatal error running tests:', err.message);
  process.exit(1);
});
