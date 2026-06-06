'use strict';

const express = require('express');
const router = express.Router();
const { getVocabulary } = require('../controllers/vocabularyController');

// POST /api/vocabulary
// Body: { category: string }
router.post('/', getVocabulary);

module.exports = router;
