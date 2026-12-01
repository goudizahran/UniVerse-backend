const jwt = require('jsonwebtoken');

// checks the user is logged in (has a valid token in the jwt cookie)
const verifyToken = (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token) {
        return res.status(401).json({
            message: "authentication required: no token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: "invalid or expired token"
        });
    }
};

// checks the user is logged in AND is an admin
const verifyAdmin = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied: admin only"
            });
        }

        next();
    });
};

// checks the user is logged in AND is a student
const verifyStudent = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'student') {
            return res.status(403).json({
                message: "Access denied: students only"
            });
        }

        next();
    });
};

// checks the user is logged in AND is an organisation
const verifyOrganisation = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'organisation') {
            return res.status(403).json({
                message: "Access denied: organisations only"
            });
        }

        next();
    });
};

module.exports = {
    verifyToken,
    verifyAdmin,
    verifyStudent,
    verifyOrganisation
};