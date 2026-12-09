const express = require('express');
const {
    loginUser,
    logoutUser,
    getMe
} = require('../controllers/authController');
const loginLimiter = require('../middlewares/loginLimiter');
const { verifyToken } = require('../middlewares/authMiddlewares');

const authRouter = express.Router();

// login a user
authRouter.post('/login', loginLimiter, loginUser);

// logout a user
authRouter.post('/logout', logoutUser);

// get the logged in user's details
authRouter.get('/me', verifyToken, getMe);

module.exports = authRouter;