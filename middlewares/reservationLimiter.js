const rateLimit = require('express-rate-limit');

// limits reserving and cancelling to stop students spamming them
// 5 attempts per IP address per minute, then 429 Too Many Requests
const reservationLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // limit each IP to 5 reserve/cancel attempts per windowMs
    message: {
        message: 'too many reservation attempts, please try again later'
    }
});

module.exports = reservationLimiter;