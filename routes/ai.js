'use strict';

const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/aiController');

// POST /api/ai
// Body: { prompt: string, systemInstruction?: string }
router.post('/', chat);

module.exports = router;
