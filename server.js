'use strict';

require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');
const rateLimit = require('express-rate-limit');
const path    = require('path');

const routes              = require('./routes/index');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// ─── App ──────────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, Postman, mobile apps)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: origin "${origin}" is not allowed.`));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ─── Body parsing ─────────────────────────────────────────────────────────────
// Writing /check sends a base64 PNG (~350kb), so we need a higher limit.
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: false, limit: '5mb' }));

// ─── Request logging ──────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ─── Rate limiting ────────────────────────────────────────────────────────────
// AI endpoints are expensive — limit each IP to 60 requests per minute.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment before trying again.' },
});

app.use('/api', aiLimiter);

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api', routes);

// ─── Serve built frontend (production) ────────────────────────────────────────
// If you run `npm run build` in the frontend and copy dist/ here, it will be served.
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath, { maxAge: '1d' }));

// SPA fallback — send index.html for any non-API route
app.get(/^(?!\/api).*/, (req, res, next) => {
  const indexFile = path.join(distPath, 'index.html');
  res.sendFile(indexFile, (err) => {
    if (err) {
      // No dist/ folder in development — that's fine
      next();
    }
  });
});

// ─── 404 + global error handler ───────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('  ┌─────────────────────────────────────────┐');
  console.log('  │   MandarinPulse API  🈶  汉语 AI 后端   │');
  console.log('  ├─────────────────────────────────────────┤');
  console.log(`  │   Running on  http://localhost:${PORT}      │`);
  console.log(`  │   Environment: ${(process.env.NODE_ENV || 'development').padEnd(25)}│`);
  console.log(`  │   OpenAI API key:  ${process.env.OPENAI_API_KEY ? '✓ configured' : '✗ MISSING    '}        │`);
  console.log('  └─────────────────────────────────────────┘');
  console.log('');

  if (!process.env.OPENAI_API_KEY) {
    console.warn('  ⚠️  WARNING: OPENAI_API_KEY is not set.');
    console.warn('     Copy .env.example to .env and add your key.');
    console.warn('     Get one at: https://platform.openai.com/api-keys\n');
  }
});

module.exports = app;