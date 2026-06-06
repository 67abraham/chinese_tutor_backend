# MandarinPulse — Node.js Backend

A clean, standalone **Node.js + Express** backend that powers the MandarinPulse Chinese learning platform. Every API endpoint calls **Claude (Anthropic)** to generate dynamic content — no static data anywhere.

---

## Project Structure

```
mandarinpulse-backend/
├── server.js                  ← Entry point — Express app + middleware
├── .env.example               ← Environment variable template
├── package.json
│
├── config/
│   └── claude.js              ← Anthropic API client (callClaude, callClaudeJSON)
│
├── controllers/               ← Business logic, one file per feature
│   ├── aiController.js        ← General tutor/practice chat
│   ├── dashboardController.js ← Personalised student dashboard
│   ├── lessonsController.js   ← AI curriculum per level
│   ├── vocabularyController.js← AI vocabulary per category
│   ├── hskController.js       ← AI HSK exam questions
│   └── progressController.js  ← Student analytics & achievements
│
├── routes/                    ← Express routers, one file per feature
│   ├── index.js               ← Registers all routers + /health check
│   ├── ai.js
│   ├── dashboard.js
│   ├── lessons.js
│   ├── vocabulary.js
│   ├── hsk.js
│   └── progress.js
│
├── middleware/
│   ├── errorHandler.js        ← Global error + 404 handler
│   └── validate.js            ← Request body validator
│
└── tests/
    └── api.test.js            ← Smoke tests (no extra libraries needed)
```

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create your `.env` file
```bash
cp .env.example .env
```

Edit `.env` and set your Anthropic API key:
```
OPENAI_API_KEY=sk-...your-key-here...
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

Get a key at: https://platform.openai.com/api-keys

### 3. Run the server

**Development** (auto-restarts on file change):
```bash
npm run dev
```

**Production**:
```bash
NODE_ENV=production npm start
```

The API will be at `http://localhost:3001`.

---

## API Endpoints

All endpoints use `POST` with `Content-Type: application/json`.

| Endpoint | Body | Returns |
|----------|------|---------|
| `GET /api/health` | — | `{ status, timestamp, apiKeyConfigured }` |
| `POST /api/ai` | `{ prompt, systemInstruction? }` | `{ text }` |
| `POST /api/dashboard` | `{ user: { name, cohort } }` | Dashboard JSON |
| `POST /api/lessons` | `{ level }` | Array of 8 lesson objects |
| `POST /api/vocabulary` | `{ category }` | Array of 6 vocabulary objects |
| `POST /api/hsk-quiz` | `{ level }` | Array of 5 quiz questions |
| `POST /api/progress` | `{ user: { name, cohort } }` | Progress + analytics JSON |

### Response shapes

**Dashboard**
```json
{
  "hskLevel": "HSK 1",
  "streakDays": 12,
  "wordsLearned": 145,
  "currentLesson": { "number": 4, "title": "Family Members", "subtitle": "...", "progressPercent": 65 },
  "todayGoals": [{ "label": "Learn 10 words", "status": "complete", "detail": "..." }],
  "dailyTip": { "chinese": "你好", "pinyin": "nǐ hǎo", "english": "Hello" }
}
```

**Lesson**
```json
{ "id": 1, "title": "Greetings", "subtitle": "...", "status": "completed", "xp": 20, "chineseWord": "你好", "pinyin": "nǐ hǎo" }
```

**Vocabulary word**
```json
{ "char": "苹果", "pinyin": "píng guǒ", "en": "Apple", "example": "我喜欢吃苹果。", "exampleEn": "I like eating apples." }
```

**HSK question**
```json
{ "id": 1, "question": "What does 谢谢 mean?", "options": ["Hello", "Thank you", "Goodbye", "Water"], "correctAnswer": "Thank you", "explanation": "..." }
```

---

## Connecting the Frontend

In your React frontend, update the base URL for API calls.

If the frontend is on port 5173 (Vite dev) and this backend is on port 3001, add a proxy in `vite.config.ts`:

```ts
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
};
```

Or use the full URL directly in your fetch calls:
```js
await fetch('http://localhost:3001/api/dashboard', { ... })
```

---

## Running Tests

Make sure the server is running first, then:
```bash
npm test
```

The test file uses only Node's built-in `http` module — no Jest, no extra installs needed.

---

## Production Deployment

1. Build the React frontend (`npm run build` in the frontend folder).
2. Copy the `dist/` folder into this backend directory.
3. The Express server automatically serves `dist/` as static files and falls back to `index.html` for SPA routing.
4. Set `NODE_ENV=production` and your `OPENAI_API_KEY` in environment variables.
5. Run `npm start`.

---

## Architecture Notes

- **`config/claude.js`** — the only file that touches the Anthropic API. To swap models or change parameters, only this file needs editing.
- **`callClaudeJSON()`** strips markdown fences before parsing, so Claude's occasional code-block wrapping never breaks the app.
- **`hskController.js`** has a safety check that ensures `correctAnswer` always matches an option — the quiz never breaks even if the model is slightly inconsistent.
- **Rate limiting** is set to 60 requests/minute per IP — enough for a classroom, not wasteful.
- **CORS** is configured via `ALLOWED_ORIGINS` in `.env`, so you can deploy frontend and backend to different domains without touching code.
