const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');


// create an instance of the Express application
const app = express();

// use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cors({
  origin: 'http://127.0.0.1:5500',
  credentials: true
}));
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/users', userRouter);

module.exports = {
  app,
};