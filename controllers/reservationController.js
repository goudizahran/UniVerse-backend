const Event = require('../models/eventModel');
const Reservation = require('../models/reservationModel');

// checks ID is a positive whole number
const isValidId = (id) => Number.isSafeInteger(id) && id > 0;

// reserve a place at an event
const reserveEvent = async (req, res) => {
    const eventId = Number(req.body.eventId);
    const studentId = req.user.id;

    if (!isValidId(eventId)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        // get event and how many places are taken
        const event = await Event.findWithReservedCount(eventId);

        if (!event || event.STATUS !== 'approved') {
            return res.status(404).json({
                message: "event not found or not open for reservations :("
            });
        }

        if (new Date(event.START_TIME) <= new Date()) {
            return res.status(400).json({
                message: "this event has already started"
            });
        }

        // student already has a reservation
        const existing = await Reservation.findOne(studentId, eventId);

        if (existing) {
            return res.status(409).json({
                message: "you already have a reservation for this event"
            });
        }

        // event is full
        if (event.RESERVED >= event.CAPACITY) {
            return res.status(400).json({
                message: "this event is fully booked :("
            });
        }

        await Reservation.create(studentId, eventId);

        return res.status(201).json({
            message: "reservation confirmed!",
            placesLeft: event.CAPACITY - event.RESERVED - 1
        });
    } catch (error) {
        // backup check in case of a duplicate 
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "you already have a reservation for this event"
            });
        }

        return res.status(500).json({
            message: "database error :("
        });
    }
};

// Get all logged-in student's reservations (past and future)
const getMyReservations = async (req, res) => {
    try {
        const reservations = await Reservation.findByStudent(req.user.id);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// cancel reservation (only before the event starts)
const cancelReservation = async (req, res) => {
    const eventId = Number(req.params.eventId);
    const studentId = req.user.id;

    if (!isValidId(eventId)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const reservation = await Reservation.findOne(studentId, eventId);

        if (!reservation) {
            return res.status(404).json({
                message: "you do not have a reservation for this event"
            });
        }

        if (new Date(reservation.START_TIME) <= new Date()) {
            return res.status(400).json({
                message: "reservations cannot be cancelled after the event has started"
            });
        }

        await Reservation.deleteOne(studentId, eventId);

        return res.status(200).json({
            message: "reservation cancelled successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

module.exports = {
    reserveEvent,
    getMyReservations,
    cancelReservation
};