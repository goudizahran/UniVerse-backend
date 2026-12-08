const express = require('express');
const {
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
} = require('../controllers/eventController');
const {
    verifyToken,
    verifyAdmin,
    verifyStudent,
    verifyOrganisation
} = require('../middlewares/authMiddlewares');

const eventRouter = express.Router();

// fixed paths go BEFORE '/:id', otherwise '/:id' would catch them
eventRouter.get('/mine', verifyOrganisation, getMyEvents);   // organisation's own events
eventRouter.get('/all', verifyAdmin, getAllEvents);          // admin: every event

eventRouter.get('/last-viewed', verifyStudent, getLastViewedEvent);      // student: last viewed event
eventRouter.delete('/last-viewed', verifyStudent, clearLastViewedEvent); // student: clear last viewed event

// student
eventRouter.get('/', verifyStudent, getAvailableEvents);     // approved upcoming events
eventRouter.get('/:id', verifyStudent, getEventById);        // one event's details

// organisation
eventRouter.post('/', verifyOrganisation, createEvent);                          // create event
eventRouter.put('/:id', verifyOrganisation, updateEvent);                        // edit event
eventRouter.get('/:id/reservations', verifyOrganisation, getEventReservations);  // see who reserved
eventRouter.put('/:id/attendance', verifyOrganisation, markAttendance);          // mark attendance

// admin
eventRouter.put('/:id/approve', verifyAdmin, approveEvent);  // approve event

// organisation (own events) or admin (any event), checked inside the controller
eventRouter.put('/:id/cancel', verifyToken, cancelEvent);    // cancel event
eventRouter.delete('/:id', verifyToken, deleteEvent);        // delete event

module.exports = eventRouter;