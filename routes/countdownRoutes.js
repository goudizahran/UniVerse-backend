const express = require('express');
const { getCountdown } = require('../controllers/countdownController');

const router = express.Router();

router.get('/', getCountdown);

module.exports = router;