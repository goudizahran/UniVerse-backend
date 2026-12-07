const { db } = require('../db');

// create a rating
// UNIQUE (STUDENT_ID, EVENT_ID) stops a second rating (ER_DUP_ENTRY)
const create = async (studentId, eventId, rating) => {
    await db.query(
        `INSERT INTO RATINGS (STUDENT_ID, EVENT_ID, RATING) VALUES (?, ?, ?)`,
        [studentId, eventId, rating]
    );
};

// get an event's ratings (anonymous: no student details selected)
const findByEvent = async (eventId) => {
    const [ratings] = await db.query(
        `SELECT RATING, CREATED_AT FROM RATINGS WHERE EVENT_ID = ? ORDER BY CREATED_AT DESC`,
        [eventId]
    );
    return ratings;
};

module.exports = {
    create,
    findByEvent
};