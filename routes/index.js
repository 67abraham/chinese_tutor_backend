'use strict';

const express = require('express');
const router = express.Router();

const aiRoutes        = require('./ai');
const dashboardRoutes = require('./dashboard');
const lessonsRoutes   = require('./lessons');
const vocabularyRoutes = require('./vocabulary');
const hskRoutes       = require('./hsk');
const progressRoutes  = require('./progress');
const writingRoutes    = require('./writing');

// Health check — no auth, no AI
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MandarinPulse API',
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!process.env.OPENAI_API_KEY,
  });
});

router.use('/ai',         aiRoutes);
router.use('/dashboard',  dashboardRoutes);
router.use('/lessons',    lessonsRoutes);
router.use('/vocabulary', vocabularyRoutes);
router.use('/hsk-quiz',   hskRoutes);
router.use('/progress',   progressRoutes);
router.use('/writing',    writingRoutes);

module.exports = router;
