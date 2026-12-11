const Event = require('../models/eventModel');
const Reservation = require('../models/reservationModel');
const { validateRequired, checkId } = require('../utils/validators');
const { canManageEvent } = require('../utils/permissions');

const allowedCategories = ['Workshop', 'Sports', 'Social', 'Academic', 'Cultural', 'Other'];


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

// cleans event fields before saving (used by create and edit)
const cleanEventFields = (fields) => {
    return {
        title: fields.title.trim(),
        description: fields.description.trim(),
        category: fields.category,
        location: fields.location.trim(),
        startTime: new Date(fields.startTime),
        endTime: new Date(fields.endTime),
        capacity: Number(fields.capacity)
    };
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

    try {
        const newEventId = await Event.create(req.user.id, cleanEventFields(req.body));
        const newEvent = await Event.findById(newEventId);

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
        const events = await Event.findByOrganisation(req.user.id);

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

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findById(id);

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

        // new capacity cannot be lower than the reservations already made
        const reservationCount = await Reservation.countByEvent(id);

        if (Number(req.body.capacity) < reservationCount) {
            return res.status(400).json({
                message: `capacity cannot be lower than the ${reservationCount} reservations already made`
            });
        }

        await Event.update(id, cleanEventFields(req.body));
        const updatedEvent = await Event.findById(id);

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

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findById(id);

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

        const reservations = await Reservation.findStudentsByEvent(id);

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

// mark student as attended (true) or absent (false)
const markAttendance = async (req, res) => {
    const id = Number(req.params.id);
    const { studentId, attended } = req.body;

    if (!checkId(id) || !checkId(Number(studentId))) {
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
        const event = await Event.findById(id);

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

        const rowsChanged = await Reservation.setAttendance(id, Number(studentId), attended);

        if (rowsChanged === 0) {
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

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findById(id);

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

        await Event.setStatus(id, 'cancelled');
        await Reservation.deleteByEvent(id);

        return res.status(200).json({
            message: "event cancelled successfully"
        });
    } catch (error) {
        console.error('error cancelling event:', error);
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// delete event (only before it starts)
// reservations and ratings are deleted automatically by ON DELETE CASCADE
const deleteEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findById(id);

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

        await Event.deleteById(id);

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
        const events = await Event.findAll();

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

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findById(id);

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

        await Event.setStatus(id, 'approved');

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
        const events = await Event.findAvailable();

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

    if (!checkId(id)) {
        return res.status(400).json({
            message: "invalid event ID"
        });
    }

    try {
        const event = await Event.findApprovedById(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        // remember the last viewed event
        res.cookie('lastViewedEvent', String(id), {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // true on Railway (HTTPS), false locally (HTTP)
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // 'none' on Railway (frontend and backend are different sites), 'lax' locally
            maxAge: 24 * 60 * 60 * 1000 // 24 hours
        });

        return res.status(200).json({
            data: event
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// get the student's last viewed event (from the lastViewedEvent cookie)
const getLastViewedEvent = async (req, res) => {
    const id = Number(req.cookies.lastViewedEvent);

    if (!checkId(id)) {
        return res.status(400).json({
            message: "no valid last viewed event"
        });
    }

    try {
        // only returns the event if it still exists and is approved
        const event = await Event.findApprovedById(id);

        if (!event) {
            return res.status(404).json({
                message: "event not found :("
            });
        }

        return res.status(200).json({
            data: event
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// clear the lastViewedEvent cookie (jwt cookie is not touched)
const clearLastViewedEvent = (req, res) => {
    res.clearCookie('lastViewedEvent', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // true on Railway (HTTPS), false locally (HTTP)
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // 'none' on Railway (frontend and backend are different sites), 'lax' locally
    });

    return res.status(200).json({
        message: "last viewed event cleared"
    });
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
    getEventById,
    getLastViewedEvent,
    clearLastViewedEvent
};