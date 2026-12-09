const express = require('express');
const {
    reserveEvent,
    getMyReservations,
    cancelReservation
} = require('../controllers/reservationController');

const { verifyStudent } = require('../middlewares/authMiddlewares');

const reservationRouter = express.Router();
const reservationLimiter = require('../middlewares/reservationLimiter');

// every route in this file is students only
reservationRouter.use(verifyStudent);

reservationRouter.post('/', reservationLimiter, reserveEvent);// reserve a place
reservationRouter.get('/mine', getMyReservations);// my reservations
reservationRouter.delete('/:eventId', reservationLimiter, cancelReservation);// cancel a reservation

module.exports = reservationRouter;