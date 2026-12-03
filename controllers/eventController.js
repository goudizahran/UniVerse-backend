const { db } = require('../db');
const { validateRequired } = require('../utils/validators');

const allowedCategories = ['Workshop', 'Sports', 'Social', 'Academic', 'Cultural', 'Other'];

// checks ID from URL is a positive whole number
const isValidId = (id) => Number.isSafeInteger(id) && id > 0;

// checks all event fields (used by create and edit)
// returns an error message, or null if everything is valid
const validateEventFields = (fields) => {
    const requiredError = validateRequired(
        fields,
        ['title', 'description', 'category', 'location', 'startTime', 'endTime']
    );
    if (requiredError) return requiredError;

    if (!allowedCategories.includes(fields.category)) {
        return 'category must be one of: ' + allowedCategories.join(', ');
    }

    const start = new Date(fields.startTime);
    const end = new Date(fields.endTime);

    if (isNaN(start) || isNaN(end)) return 'invalid start time or end time';
    if (start <= new Date()) return 'start time must be in the future';
    if (end <= start) return 'end time must be after start time';

    const capacity = Number(fields.capacity);
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
        return 'capacity must be a positive whole number';
    }

    return null;
};

// gets one event by ID, or null if it doesn't exist
const findEvent = async (id) => {
    const [events] = await db.query(`SELECT * FROM EVENTS WHERE ID = ?`, [id]);
    return events.length === 0 ? null : events[0];
};

// admins can manage any event, organisations can only manage their own events
const canManageEvent = (user, event) => {
    if (user.role === 'admin') return true;
    return user.role === 'organisation' && event.ORGANISATION_ID === user.id;
};

// checks the event has already started
const hasStarted = (event) => new Date(event.START_TIME) <= new Date();


//ORGANISATION

// create new event (starts as pending until an approved by admin)
const createEvent = async (req, res) => {
    const validationError = validateEventFields(req.body);
    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    const { title, description, category, location, startTime, endTime, capacity } = req.body;

    try {
        const query = `INSERT INTO EVENTS
            (ORGANISATION_ID, TITLE, DESCRIPTION, CATEGORY, LOCATION, START_TIME, END_TIME, CAPACITY)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

        const [result] = await db.query(query, [
            req.user.id,
            title.trim(),
            description.trim(),
            category,
            location.trim(),
            new Date(startTime),
            new Date(endTime),
            Number(capacity)
        ]);

        const newEvent = await findEvent(result.insertId);

        return res.status(201).json({
            message: "event created and waiting for admin approval :)",
            data: newEvent
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// get logged in organisation's own events, with reservation counts
const getMyEvents = async (req, res) => {
    try {
        const query = `SELECT e.*, COUNT(r.ID) AS RESERVATIONS
            FROM EVENTS AS e
            LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
            WHERE e.ORGANISATION_ID = ?
            GROUP BY e.ID
            ORDER BY e.START_TIME`;

        const [events] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            status: "success!",
            results: events.length,
            data: events
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// edit an event (goes back to pending for re-approval)
const updateEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (event.ORGANISATION_ID !== req.user.id) {
            return res.status(403).json({
                message: "you can only edit your own events"
            });
        }

        if (event.STATUS === 'cancelled') {
            return res.status(400).json({
                message: "cancelled events cannot be edited"
            });
        }

        if (hasStarted(event)) {
            return res.status(400).json({
                message: "events that have already started cannot be edited"
            });
        }

        const validationError = validateEventFields(req.body);
        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const { title, description, category, location, startTime, endTime, capacity } = req.body;

        // new capacity cannot be lower than the reservations already made
        const [counts] = await db.query(
            `SELECT COUNT(*) AS TOTAL FROM RESERVATIONS WHERE EVENT_ID = ?`,
            [id]
        );

        if (Number(capacity) < counts[0].TOTAL) {
            return res.status(400).json({
                message: `capacity cannot be lower than the ${counts[0].TOTAL} reservations already made`
            });
        }

        const query = `UPDATE EVENTS
            SET TITLE = ?, DESCRIPTION = ?, CATEGORY = ?, LOCATION = ?,
                START_TIME = ?, END_TIME = ?, CAPACITY = ?, STATUS = 'pending'
            WHERE ID = ?`;

        await db.query(query, [
            title.trim(),
            description.trim(),
            category,
            location.trim(),
            new Date(startTime),
            new Date(endTime),
            Number(capacity),
            id
        ]);

        const updatedEvent = await findEvent(id);

        return res.status(200).json({
            message: "Event updated and waiting for admin approval",
            data: updatedEvent
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// get students who reserved one of the organisation's events
const getEventReservations = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (event.ORGANISATION_ID !== req.user.id) {
            return res.status(403).json({
                message: "you can only view reservations for your own events"
            });
        }

        const query = `SELECT r.STUDENT_ID, u.USERNAME, u.EMAIL, r.ATTENDED, r.CREATED_AT
            FROM RESERVATIONS AS r
            INNER JOIN USERS AS u ON r.STUDENT_ID = u.ID
            WHERE r.EVENT_ID = ?
            ORDER BY u.USERNAME`;

        const [reservations] = await db.query(query, [id]);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// mark student as attended (true) or absent (false)
const markAttendance = async (req, res) => {
    const id = Number(req.params.id);
    const { studentId, attended } = req.body;

    if (!isValidId(id) || !isValidId(Number(studentId))) {
        return res.status(400).json({
            message: "invalid event ID or student ID"
        });
    }

    if (typeof attended !== 'boolean') {
        return res.status(400).json({
            message: "attended must be true or false"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (event.ORGANISATION_ID !== req.user.id) {
            return res.status(403).json({
                message: "you can only mark attendance for your own events"
            });
        }

        if (event.STATUS === 'cancelled') {
            return res.status(400).json({
                message: "cannot mark attendance for a cancelled event"
            });
        }

        if (!hasStarted(event)) {
            return res.status(400).json({
                message: "attendance can only be marked once the event has started"
            });
        }

        const query = `UPDATE RESERVATIONS SET ATTENDED = ?
            WHERE EVENT_ID = ? AND STUDENT_ID = ?`;
        const [result] = await db.query(query, [attended, id, Number(studentId)]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "this student does not have a reservation for this event"
            });
        }

        return res.status(200).json({
            message: attended ? "student marked as attended" : "student marked as absent"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};


//ORGANISATION OR ADMIN

// cancel event (only before it starts) and remove its reservations
const cancelEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (!canManageEvent(req.user, event)) {
            return res.status(403).json({
                message: "you do not have permission to cancel this event"
            });
        }

        if (event.STATUS === 'cancelled') {
            return res.status(400).json({
                message: "event is already cancelled"
            });
        }

        if (hasStarted(event)) {
            return res.status(400).json({
                message: "events that have already started cannot be cancelled"
            });
        }

        await db.query(`UPDATE EVENTS SET STATUS = 'cancelled' WHERE ID = ?`, [id]);
        await db.query(`DELETE FROM RESERVATIONS WHERE EVENT_ID = ?`, [id]);

        return res.status(200).json({
            message: "event cancelled successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// delete event (only before it starts)
// reservations and ratings are deleted automatically by ON DELETE CASCADE
const deleteEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (!canManageEvent(req.user, event)) {
            return res.status(403).json({
                message: "you do not have permission to delete this event"
            });
        }

        if (hasStarted(event)) {
            return res.status(400).json({
                message: "events that have already started cannot be deleted"
            });
        }

        await db.query(`DELETE FROM EVENTS WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "event deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};


//ADMIN

// get all events, with organisation name and reservation count
const getAllEvents = async (req, res) => {
    try {
        const query = `SELECT e.*, u.USERNAME AS ORGANISATION, COUNT(r.ID) AS RESERVATIONS
            FROM EVENTS AS e
            INNER JOIN USERS AS u ON e.ORGANISATION_ID = u.ID
            LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
            GROUP BY e.ID, u.USERNAME
            ORDER BY e.START_TIME`;

        const [events] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: events.length,
            data: events
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// approve pending event
const approveEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await findEvent(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        if (event.STATUS !== 'pending') {
            return res.status(400).json({
                message: "only pending events can be approved"
            });
        }

        await db.query(`UPDATE EVENTS SET STATUS = 'approved' WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "event approved successfully!"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};


//STUDENT

// get approved events that haven't started yet, with places left
const getAvailableEvents = async (req, res) => {
    try {
        const query = `SELECT e.ID, e.TITLE, e.DESCRIPTION, e.CATEGORY, e.LOCATION,
                e.START_TIME, e.END_TIME, e.CAPACITY,
                u.USERNAME AS ORGANISATION,
                e.CAPACITY - COUNT(r.ID) AS PLACES_LEFT
            FROM EVENTS AS e
            INNER JOIN USERS AS u ON e.ORGANISATION_ID = u.ID
            LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
            WHERE e.STATUS = 'approved' AND e.START_TIME > NOW()
            GROUP BY e.ID, u.USERNAME
            ORDER BY e.START_TIME`;

        const [events] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: events.length,
            data: events
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// get one approved event's details
const getEventById = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const query = `SELECT e.ID, e.TITLE, e.DESCRIPTION, e.CATEGORY, e.LOCATION,
                e.START_TIME, e.END_TIME, e.CAPACITY,
                u.USERNAME AS ORGANISATION,
                e.CAPACITY - COUNT(r.ID) AS PLACES_LEFT
            FROM EVENTS AS e
            INNER JOIN USERS AS u ON e.ORGANISATION_ID = u.ID
            LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
            WHERE e.ID = ? AND e.STATUS = 'approved'
            GROUP BY e.ID, u.USERNAME`;

        const [events] = await db.query(query, [id]);

        if (events.length === 0) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        return res.status(200).json({
            data: events[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

module.exports = {
    createEvent,
    getMyEvents,
    updateEvent,
    getEventReservations,
    markAttendance,
    cancelEvent,
    deleteEvent,
    getAllEvents,
    approveEvent,
    getAvailableEvents,
    getEventById
};