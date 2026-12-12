const bcrypt = require('bcrypt');
const User = require('../models/userModel');
const { sanitizeInput } = require('../utils/validators');
const signToken = require('../utils/signToken');

const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: 'please provide both email and password.'
        });
    }

    try {
        // parameterized query prevents SQL injection
        const user = await User.findByEmail(cleanEmail);

        if (!user) {
            return res.status(401).json({
                message: 'invalid email or password.'
            });
        }

        // compare entered password with stored hash
        const isMatch = await bcrypt.compare(password, user.PASSWORD);

        if (!isMatch) {
            return res.status(401).json({
                message: 'invalid email or password.'
            });
        }

        // create token
        const token = signToken(user.ID, user.ROLE);

        // set token in cookie
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // true on Railway (HTTPS), false locally (HTTP)
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', 
            // 'none' on Railway (frontend and backend are different sites), 'lax' locally
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        return res.status(200).json({
            message: 'user logged in successfully :)',
            user: {
                id: user.ID,
                username: user.USERNAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'login error :('
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // true on Railway (HTTPS), false locally (HTTP)
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // 'none' on Railway (frontend and backend are different sites), 'lax' locally
    });

    return res.status(200).json({
        message: 'user logged out successfully :)'
    });
    
};

// get logged in user's details (frontend uses this to check who is logged in)
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'user not found :('
            });
        }

        return res.status(200).json({
            user: user
        });
    } catch (error) {
        return res.status(500).json({
            message: 'database error :('
        });
    }
};

module.exports = {
    loginUser,
    logoutUser,
    getMe
};