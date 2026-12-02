const express = require('express');
const {
    retrieveAllUsers,
    createUser,
    retrieveUserById,
    updateUserById,
    resetUserPassword,
    deleteUserById
} = require('../controllers/userController');

const { verifyAdmin } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

// every route in this file is admin only
userRouter.use(verifyAdmin);

// all users
userRouter.post('/', createUser);          // create new user
userRouter.get('/', retrieveAllUsers);     // get all users

// specific user
userRouter.get('/:id', retrieveUserById);              // get specific user
userRouter.put('/:id', updateUserById);                // update username/email
userRouter.put('/:id/password', resetUserPassword);    // reset password
userRouter.delete('/:id', deleteUserById);             // delete user

module.exports = userRouter;