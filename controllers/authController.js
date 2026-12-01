const bcrypt = require('bcrypt');
const { db } = require('../db');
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

    // parameterized query prevents SQL injection
    const query = `SELECT * FROM USERS WHERE EMAIL = ?`;

    try {
        const [users] = await db.query(query, [cleanEmail]);

        if (users.length === 0) {
            return res.status(401).json({
                message: 'invalid email or password.'
            });
        }

        const user = users[0];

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
            secure: false, // set to true once HTTPS is added
            sameSite: 'lax',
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
        secure: false, // set to true once HTTPS is added
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'user logged out successfully :)'
    });
};

module.exports = {
    loginUser,
    logoutUser
};