const { db } = require('../db');

// get all admin accounts
const findAdmins = async () => {
    const [admins] = await db.query(`SELECT ID FROM USERS WHERE ROLE = 'admin'`);
    return admins;
};

// find a user by email (includes password hash, used for login only), or null
const findByEmail = async (email) => {
    // parameterized query prevents SQL injection
    const [users] = await db.query(`SELECT * FROM USERS WHERE EMAIL = ?`, [email]);
    return users.length === 0 ? null : users[0];
};

// get all users (without passwords)
const findAll = async () => {
    const [users] = await db.query(`SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS`);
    return users;
};

// find user by ID (without password), or null
const findById = async (id) => {
    const [users] = await db.query(
        `SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?`,
        [id]
    );
    return users.length === 0 ? null : users[0];
};

// create a user and return the new ID
const create = async (username, email, hashedPassword, role) => {
    const query = `INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
        VALUES (?, ?, ?, ?)`;
    const [result] = await db.query(query, [username, email, hashedPassword, role]);
    return result.insertId;
};

// update username and email
const update = async (id, username, email) => {
    await db.query(`UPDATE USERS SET USERNAME = ?, EMAIL = ? WHERE ID = ?`, [username, email, id]);
};

// update password, returns number of rows changed (0 = user not found)
const updatePassword = async (id, hashedPassword) => {
    const [result] = await db.query(`UPDATE USERS SET PASSWORD = ? WHERE ID = ?`, [hashedPassword, id]);
    return result.affectedRows;
};

// delete user, returns number of rows deleted (0 = user not found)
// their events, reservations and ratings are deleted automatically by ON DELETE CASCADE
const deleteById = async (id) => {
    const [result] = await db.query(`DELETE FROM USERS WHERE ID = ?`, [id]);
    return result.affectedRows;
};

module.exports = {
    findAdmins,
    findByEmail,
    findAll,
    findById,
    create,
    update,
    updatePassword,
    deleteById
};