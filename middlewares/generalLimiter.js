const rateLimit = require('express-rate-limit');

// limits every request to stop anyone flooding the API
// 80 requests per IP address per minute, then 429 Too Many Requests
const generalLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 80, // limit each IP to 80 requests per windowMs
    message: {
        message: 'too many requests, please slow down'
    }
});

module.exports = generalLimiter;