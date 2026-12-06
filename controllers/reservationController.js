const { db } = require('../db');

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
        const eventQuery = `SELECT e.*, COUNT(r.ID) AS RESERVED
            FROM EVENTS AS e
            LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
            WHERE e.ID = ?
            GROUP BY e.ID`;
        const [events] = await db.query(eventQuery, [eventId]);

        if (events.length === 0 || events[0].STATUS !== 'approved') {
            return res.status(404).json({
                message: "event not found or not open for reservations :("
            });
        }

        const event = events[0];

        if (new Date(event.START_TIME) <= new Date()) {
            return res.status(400).json({
                message: "this event has already started"
            });
        }

        // student already has a reservation
        const [existing] = await db.query(
            `SELECT ID FROM RESERVATIONS WHERE STUDENT_ID = ? AND EVENT_ID = ?`,
            [studentId, eventId]
        );

        if (existing.length > 0) {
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

        const query = `INSERT INTO RESERVATIONS (STUDENT_ID, EVENT_ID) VALUES (?, ?)`;
        await db.query(query, [studentId, eventId]);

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
        const         const query = `SELECT r.EVENT_ID, e.TITLE, e.DESCRIPTION, e.CATEGORY, e.LOCATION,
                e.START_TIME, e.END_TIME, e.STATUS,
                u.USERNAME AS ORGANISATION,
                r.ATTENDED, r.CREATED_AT AS RESERVED_AT,
                rt.RATING AS MY_RATING
            FROM RESERVATIONS AS r
            INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
            INNER JOIN USERS AS u ON e.ORGANISATION_ID = u.ID
            LEFT JOIN RATINGS AS rt ON rt.EVENT_ID = r.EVENT_ID AND rt.STUDENT_ID = r.STUDENT_ID
            WHERE r.STUDENT_ID = ?
            ORDER BY e.START_TIME`;

        const [reservations] = await db.query(query, [req.user.id]);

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
        const query = `SELECT r.ID, e.START_TIME
            FROM RESERVATIONS AS r
            INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
            WHERE r.STUDENT_ID = ? AND r.EVENT_ID = ?`;
        const [reservations] = await db.query(query, [studentId, eventId]);

        if (reservations.length === 0) {
            return res.status(404).json({
                message: "you do not have a reservation for this event"
            });
        }

        if (new Date(reservations[0].START_TIME) <= new Date()) {
            return res.status(400).json({
                message: "reservations cannot be cancelled after the event has started"
            });
        }

        await db.query(
            `DELETE FROM RESERVATIONS WHERE STUDENT_ID = ? AND EVENT_ID = ?`,
            [studentId, eventId]
        );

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