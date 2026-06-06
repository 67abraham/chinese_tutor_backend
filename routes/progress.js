'use strict';

const express = require('express');
const router = express.Router();
const { getProgress } = require('../controllers/progressController');

// POST /api/progress
// Body: { user: { name: string, cohort: string } }
router.post('/', getProgress);

module.exports = router;
