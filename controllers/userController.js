const bcrypt = require('bcrypt');
const User = require('../models/userModel');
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
        const users = await User.findAll();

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

        const newUserId = await User.create(cleanUsername, cleanEmail, hashedPassword, role);
        const newUser = await User.findById(newUserId);

        return res.status(201).json({
            message: "user created successfully :)",
            data: newUser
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
        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "user not found :("
            });
        }

        return res.status(200).json({
            status: "success",
            data: user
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
        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "user not found :("
            });
        }

        // keep the old value for anything not provided
        const updatedUsername = username ? username.trim() : user.USERNAME;
        const updatedEmail = email ? sanitizeInput(email) : user.EMAIL;

        const emailError = validateEmail(updatedEmail);
        if (emailError) {
            return res.status(400).json({
                message: emailError
            });
        }

        await User.update(id, updatedUsername, updatedEmail);
        const updatedUser = await User.findById(id);

        return res.status(200).json({
            message: "user updated successfully :)",
            data: updatedUser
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

        const rowsChanged = await User.updatePassword(id, hashedPassword);

        if (rowsChanged === 0) {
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
        const rowsDeleted = await User.deleteById(id);

        if (rowsDeleted === 0) {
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