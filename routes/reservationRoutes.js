const express = require('express');
const {
    reserveEvent,
    getMyReservations,
    cancelReservation
} = require('../controllers/reservationController');

const { verifyStudent } = require('../middlewares/authMiddlewares');

const reservationRouter = express.Router();

// every route in this file is students only
reservationRouter.use(verifyStudent);

reservationRouter.post('/', reserveEvent);                 // reserve a place
reservationRouter.get('/mine', getMyReservations);         // my reservations
reservationRouter.delete('/:eventId', cancelReservation);  // cancel a reservation

module.exports = reservationRouter;