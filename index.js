const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const eventRouter = require('./routes/eventRoutes');
const reservationRouter = require('./routes/reservationRoutes');
const ratingRouter = require('./routes/ratingRoutes');
const generalLimiter = require('./middlewares/generalLimiter');
const notFound = require('./middlewares/notFound');
const countdownRouter = require('./routes/countdownRoutes');

// create an instance of the Express application
const app = express();

// on Railway, requests come through a proxy
// this lets the rate limiter see each visitor's real IP address
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1); 
}

// use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL, // the frontend's address, from .env
  credentials: true
}));
app.use(cookieParser());
app.use(generalLimiter); // limit all requests
app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/events', eventRouter);
app.use('/reservations', reservationRouter);
app.use('/ratings', ratingRouter);
app.use('/countdown', countdownRouter);
// any address that didn't match a route above
app.use(notFound);

module.exports = {
  app,
};