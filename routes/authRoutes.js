const express = require('express');
const {
    loginUser,
    logoutUser
} = require('../controllers/authController');
const loginLimiter = require('../middlewares/loginLimiter');

const authRouter = express.Router();

// login a user
authRouter.post('/login', loginLimiter, loginUser);

// logout a user
authRouter.post('/logout', logoutUser);

module.exports = authRouter;