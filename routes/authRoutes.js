const express = require('express');
const {
    loginUser,
    logoutUser
} = require('../controllers/authController');

const authRouter = express.Router();

// login a user
authRouter.post('/login', loginUser);

// logout a user
authRouter.post('/logout', logoutUser);

module.exports = authRouter;