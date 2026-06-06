'use strict';

const express = require('express');
const router = express.Router();
const { getCharacters, checkWriting } = require('../controllers/writingController');

// POST /api/writing/characters
// Body: { level, topic, seenChars }
router.post('/characters', getCharacters);

// POST /api/writing/check
// Body: { imageBase64, char, pinyin, meaning, strokes }
router.post('/check', checkWriting);

module.exports = router;
