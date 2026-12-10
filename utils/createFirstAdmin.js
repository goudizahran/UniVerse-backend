const bcrypt = require('bcrypt');
const User = require('../models/userModel');
const { sanitizeInput, validateEmail, validatePassword } = require('./validators');

// creates the first admin account if no admin exists yet
// returns an error message, or null 
const createFirstAdmin = async () => {
    const admins = await User.findAdmins();

    if (admins.length > 0) {
        console.log('admin account already exists.');
        return null;
    }

    const username = process.env.ADMIN_USERNAME;
    const email = sanitizeInput(process.env.ADMIN_EMAIL);
    const password = process.env.ADMIN_PASSWORD;

    if (!username || !email || !password) {
        return 'ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env';
    }

    const emailError = validateEmail(email);
    if (emailError) {
        return 'admin email is not valid: ' + emailError;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
        return 'admin password is not strong enough: ' + passwordError;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create(username, email, hashedPassword, 'admin');

    console.log('first admin account created!');
    return null;
};

module.exports = createFirstAdmin;