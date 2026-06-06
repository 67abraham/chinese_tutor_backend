'use strict';

const express = require('express');
const router = express.Router();
const { getDashboard } = require('../controllers/dashboardController');

// POST /api/dashboard
// Body: { user: { name: string, cohort: string } }
router.post('/', getDashboard);

module.exports = router;
