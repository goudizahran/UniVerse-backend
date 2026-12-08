const rateLimit = require('express-rate-limit');

// limits login attempts to stop password guessing
// 5 attempts per IP address per minute, then 429 Too Many Requests
const loginLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // limit each IP to 5 login attempts per windowMs
    message: {
        message: 'too many login attempts, please try again later'
    }
});

module.exports = loginLimiter;