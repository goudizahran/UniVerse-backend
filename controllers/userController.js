const { db } = require('../db');
const bcrypt = require('bcrypt');
const {
    sanitizeInput,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');

const allowedRoles = ['admin', 'student', 'organisation'];

// checks an ID from the URL is a positive whole number
const isValidId = (id) => Number.isSafeInteger(id) && id > 0;

// retrieve all users 
const retrieveAllUsers = async (req, res) => {
    try {
        const query = `SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS`;
        const [users] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error"
        });
    }
};

// create a new user (admin, student, organisation)
const createUser = async (req, res) => {
    const { username, email, password, role } = req.body;

    // check required fields
    const requiredError = validateRequired(
        { username, email, password, role },
        ['username', 'email', 'password', 'role']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    // clean input (email lowercased, username trimmed)
    const cleanUsername = username.trim();
    const cleanEmail = sanitizeInput(email);

    // validate role
    if (!allowedRoles.includes(role)) {
        return res.status(400).json({
            message: "role must be admin, student or organisation"
        });
    }

    // validate email
    const emailError = validateEmail(cleanEmail);
    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    // validate password
    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    try {
        // hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        const query = `INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)`;
        const [result] = await db.query(query, [cleanUsername, cleanEmail, hashedPassword, role]);

        const createdUserQuery = `SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?`;
        const [newUser] = await db.query(createdUserQuery, [result.insertId]);

        return res.status(201).json({
            message: "user created successfully :)",
            data: newUser[0]
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'email already exists'
            });
        }

        return res.status(500).json({
            message: "database error :("
        });
    }
};

// retrieve user by ID
const retrieveUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid user ID"
        });
    }

    try {
        const query = `SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?`;
        const [users] = await db.query(query, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "user not found :("
            });
        }

        return res.status(200).json({
            status: "success",
            data: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// update user's username/email (role cannot be changed)
const updateUserById = async (req, res) => {
    const id = Number(req.params.id);
    const { username, email } = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid user ID"
        });
    }

    if (!username && !email) {
        return res.status(400).json({
            message: "please provide a username or email to update."
        });
    }

    try {
        const [users] = await db.query(`SELECT * FROM USERS WHERE ID = ?`, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "user not found :("
            });
        }

        // keep the old value for anything not provided
        const updatedUsername = username ? username.trim() : users[0].USERNAME;
        const updatedEmail = email ? sanitizeInput(email) : users[0].EMAIL;

        const emailError = validateEmail(updatedEmail);
        if (emailError) {
            return res.status(400).json({
                message: emailError
            });
        }

        const query = `UPDATE USERS SET USERNAME = ?, EMAIL = ? WHERE ID = ?`;
        await db.query(query, [updatedUsername, updatedEmail, id]);

        const [updatedUser] = await db.query(
            `SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?`,
            [id]
        );

        return res.status(200).json({
            message: "user updated successfully :)",
            data: updatedUser[0]
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'email already exists'
            });
        }

        return res.status(500).json({
            message: "database error :("
        });
    }
};

// reset user's password
const resetUserPassword = async (req, res) => {
    const id = Number(req.params.id);
    const { password } = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid user ID"
        });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        const query = `UPDATE USERS SET PASSWORD = ? WHERE ID = ?`;
        const [result] = await db.query(query, [hashedPassword, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "user not found :("
            });
        }

        return res.status(200).json({
            message: "password reset successfully :)"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

// delete user by ID, their events, reservations and ratings are deleted automatically by ON DELETE CASCADE
const deleteUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "invalid user ID"
        });
    }
    // admins cannot delete their own account
    if (id === req.user.id) {
        return res.status(400).json({
            message: "You cannot delete your own account"
        });
    }
    try {
        const query = `DELETE FROM USERS WHERE ID = ?`;
        const [result] = await db.query(query, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "user not found"
            });
        }

        return res.status(200).json({
            message: "user deleted successfully!"
        });
    } catch (error) {
        return res.status(500).json({
            message: "database error :("
        });
    }
};

module.exports = {
    retrieveAllUsers,
    createUser,
    retrieveUserById,
    updateUserById,
    resetUserPassword,
    deleteUserById
};