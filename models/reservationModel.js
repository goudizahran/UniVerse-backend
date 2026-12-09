const { db } = require('../db');

// get one student's reservation for one event, with the event's times, or null
// used by reserve (already reserved?), cancel (started?) and rate (attended? ended?)
const findOne = async (studentId, eventId) => {
    const query = `SELECT r.ID, r.ATTENDED, e.START_TIME, e.END_TIME
        FROM RESERVATIONS AS r
        INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
        WHERE r.STUDENT_ID = ? AND r.EVENT_ID = ?`;
    const [reservations] = await db.query(query, [studentId, eventId]);
    return reservations.length === 0 ? null : reservations[0];
};

// create a reservation
const create = async (studentId, eventId) => {
    await db.query(`INSERT INTO RESERVATIONS (STUDENT_ID, EVENT_ID) VALUES (?, ?)`, [studentId, eventId]);
};

// delete one student's reservation for one event
const deleteOne = async (studentId, eventId) => {
    await db.query(`DELETE FROM RESERVATIONS WHERE STUDENT_ID = ? AND EVENT_ID = ?`, [studentId, eventId]);
};

// delete all reservations for an event (used when an event is cancelled)
const deleteByEvent = async (eventId) => {
    await db.query(`DELETE FROM RESERVATIONS WHERE EVENT_ID = ?`, [eventId]);
};

// count reservations for an event 
const countByEvent = async (eventId) => {
    const [reservations] = await db.query(
        `SELECT ID FROM RESERVATIONS WHERE EVENT_ID = ?`,
        [eventId]
    );
    return reservations.length;
};

// get the event ID of every reservation (used to count reservations for a list of events)
const findAllEventIds = async () => {
    const [reservations] = await db.query(`SELECT EVENT_ID FROM RESERVATIONS`);
    return reservations;
};

// get the students who reserved an event (organisation)
const findStudentsByEvent = async (eventId) => {
    const query = `SELECT r.STUDENT_ID, u.USERNAME, u.EMAIL, r.ATTENDED, r.CREATED_AT
        FROM RESERVATIONS AS r
        INNER JOIN USERS AS u ON r.STUDENT_ID = u.ID
        WHERE r.EVENT_ID = ?
        ORDER BY u.USERNAME`;
    const [reservations] = await db.query(query, [eventId]);
    return reservations;
};

// get all of a student's reservations with event details and their own rating
const findByStudent = async (studentId) => {
    const query = `SELECT r.EVENT_ID, e.TITLE, e.DESCRIPTION, e.CATEGORY, e.LOCATION,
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
    const [reservations] = await db.query(query, [studentId]);
    return reservations;
};

// mark attendance, returns number of rows changed (0 = no reservation)
const setAttendance = async (eventId, studentId, attended) => {
    const query = `UPDATE RESERVATIONS SET ATTENDED = ?
        WHERE EVENT_ID = ? AND STUDENT_ID = ?`;
    const [result] = await db.query(query, [attended, eventId, studentId]);
    return result.affectedRows;
};

module.exports = {
    findOne,
    create,
    deleteOne,
    deleteByEvent,
    countByEvent,
    findAllEventIds,
    findStudentsByEvent,
    findByStudent,
    setAttendance
};