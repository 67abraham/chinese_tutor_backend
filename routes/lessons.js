'use strict';

const express = require('express');
const router = express.Router();
const { getLessons } = require('../controllers/lessonsController');

// POST /api/lessons
// Body: { level: "Beginner" | "Intermediate" | "Advanced" }
router.post('/', getLessons);

module.exports = router;
