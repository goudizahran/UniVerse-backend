const { db } = require('../db');

// get event by ID, or null if it doesn't exist
const findById = async (id) => {
    const [events] = await db.query(`SELECT * FROM EVENTS WHERE ID = ?`, [id]);
    return events.length === 0 ? null : events[0];
};

// get one event with how many places are taken, or null
const findWithReservedCount = async (id) => {
    const query = `SELECT e.*, COUNT(r.ID) AS RESERVED
        FROM EVENTS AS e
        LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
        WHERE e.ID = ?
        GROUP BY e.ID`;
    const [events] = await db.query(query, [id]);
    return events.length === 0 ? null : events[0];
};

// create an event (starts as pending) and return the new ID
const create = async (organisationId, event) => {
    const query = `INSERT INTO EVENTS
        (ORGANISATION_ID, TITLE, DESCRIPTION, CATEGORY, LOCATION, START_TIME, END_TIME, CAPACITY)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    const [result] = await db.query(query, [
        organisationId,
        event.title,
        event.description,
        event.category,
        event.location,
        event.startTime,
        event.endTime,
        event.capacity
    ]);

    return result.insertId;
};

// update all fields and set back to pending for re-approval
const update = async (id, event) => {
    const query = `UPDATE EVENTS
        SET TITLE = ?, DESCRIPTION = ?, CATEGORY = ?, LOCATION = ?,
            START_TIME = ?, END_TIME = ?, CAPACITY = ?, STATUS = 'pending'
        WHERE ID = ?`;

    await db.query(query, [
        event.title,
        event.description,
        event.category,
        event.location,
        event.startTime,
        event.endTime,
        event.capacity,
        id
    ]);
};

// change an event's status ('approved' or 'cancelled')
const setStatus = async (id, status) => {
    await db.query(`UPDATE EVENTS SET STATUS = ? WHERE ID = ?`, [status, id]);
};

// delete an event
// reservations and ratings are deleted automatically by ON DELETE CASCADE
const deleteById = async (id) => {
    await db.query(`DELETE FROM EVENTS WHERE ID = ?`, [id]);
};

// get an organisation's own events, with reservation counts
const findByOrganisation = async (organisationId) => {
    const query = `SELECT e.*, COUNT(r.ID) AS RESERVATIONS
        FROM EVENTS AS e
        LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
        WHERE e.ORGANISATION_ID = ?
        GROUP BY e.ID
        ORDER BY e.START_TIME`;
    const [events] = await db.query(query, [organisationId]);
    return events;
};

// get all events, with organisation name and reservation count (admin)
const findAll = async () => {
    const query = `SELECT e.*, u.USERNAME AS ORGANISATION, COUNT(r.ID) AS RESERVATIONS
        FROM EVENTS AS e
        INNER JOIN USERS AS u ON e.ORGANISATION_ID = u.ID
        LEFT JOIN RESERVATIONS AS r ON r.EVENT_ID = e.ID
        GROUP BY e.ID, u.USERNAME
        ORDER BY e.START_TIME`;
    const [events] = await db.query(query);
    return events;
};

// get approved events that haven't started yet, with places left (students)
const findAvailable = async () => {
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
    return events;
};

// get one approved event's details with places left, or null (students)
const findApprovedById = async (id) => {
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
    return events.length === 0 ? null : events[0];
};

module.exports = {
    findById,
    findWithReservedCount,
    create,
    update,
    setStatus,
    deleteById,
    findByOrganisation,
    findAll,
    findAvailable,
    findApprovedById
};