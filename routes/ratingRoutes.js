const express = require('express');
const {
    rateEvent,
    getEventRatings
} = require('../controllers/ratingController');

const { verifyToken, verifyStudent } = require('../middlewares/authMiddlewares');

const ratingRouter = express.Router();

ratingRouter.post('/', verifyStudent, rateEvent);                      // student rates event
ratingRouter.get('/event/:eventId', verifyToken, getEventRatings);     // organisation/admin view ratings

module.exports = ratingRouter;