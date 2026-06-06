'use strict';

const express = require('express');
const router = express.Router();
const { getHSKQuiz } = require('../controllers/hskController');

// POST /api/hsk-quiz
// Body: { level: "1" | "2" | "3" | "4" | "5" | "6" }
router.post('/', getHSKQuiz);

module.exports = router;
