const { db } = require('../db');

// checks ID is a positive whole number
const isValidId = (id) => Number.isSafeInteger(id) && id > 0;

// admins can view any event's ratings, organisations only their own
const canManageEvent = (user, event) => {
    if (user.role === 'admin') return true;
    return user.role === 'organisation' && event.ORGANISATION_ID === user.id;
};

// student rates event they attended (once, only after it has ended)
const rateEvent = async (req, res) => {
    const eventId = Number(req.body.eventId);
    const rating = Number(req.body.rating);
    const studentId = req.user.id;

    if (!isValidId(eventId)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
            message: "rating must be a whole number from 1 to 5"
        });
    }

    try {
        const query = `SELECT r.ATTENDED, e.END_TIME
            FROM RESERVATIONS AS r
            INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
            WHERE r.STUDENT_ID = ? AND r.EVENT_ID = ?`;
        const [reservations] = await db.query(query, [studentId, eventId]);

        // No reservation, not marked yet (NULL) or marked absent (0)
        if (reservations.length === 0 || !reservations[0].ATTENDED) {
            return res.status(403).json({
                message: "only students who attended can rate this event"
            });
        }

        if (new Date(reservations[0].END_TIME) > new Date()) {
            return res.status(400).json({
                message: "you can only rate an event after it has ended"
            });
        }

        await db.query(
            `INSERT INTO RATINGS (STUDENT_ID, EVENT_ID, RATING) VALUES (?, ?, ?)`,
            [studentId, eventId, rating]
        );

        return res.status(201).json({
            message: "thank you for rating this event!"
        });
    } catch (error) {
        // UNIQUE (STUDENT_ID, EVENT_ID) stops a second rating
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "you have already rated this event"
            });
        }

        return res.status(500).json({
            message: "database error :("
        });
    }
};

// organisation (own events) or admin (any event) views event's ratings
// ratings are anonymous
const getEventRatings = async (req, res) => {
    const eventId = Number(req.params.eventId);

    if (!isValidId(eventId)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const [events] = await db.query(`SELECT * FROM EVENTS WHERE ID = ?`, [eventId]);

        if (events.length === 0) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (!canManageEvent(req.user, events[0])) {
            return res.status(403).json({
                message: "you do not have permission to view these ratings"
            });
        }

        const [ratings] = await db.query(
            `SELECT RATING, CREATED_AT FROM RATINGS WHERE EVENT_ID = ? ORDER BY CREATED_AT DESC`,
            [eventId]
        );

        // no ratings yet
        if (ratings.length === 0) {
            return res.status(200).json({
                message: "no ratings have been submitted for this event",
                results: 0,
                average: null,
                data: []
            });
        }

        // average rating
        let total = 0;
        for (const r of ratings) {
            total += r.RATING;
        }
        const average = Number((total / ratings.length).toFixed(1));

        return res.status(200).json({
            status: "success",
            results: ratings.length,
            average: average,
            data: ratings
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :)"
        });
    }
};

module.exports = {
    rateEvent,
    getEventRatings
};