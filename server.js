const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createEventTable,
  createReservationTable,
  createRatingTable } = require('./db.js');
const createFirstAdmin = require('./utils/createFirstAdmin');
const dotenv = require('dotenv');
dotenv.config();

async function startServer() {
  try {
    // USERS first because the other tables point to it
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    await db.query(createEventTable);
    console.log('Events table created or already exists.');

    await db.query(createReservationTable);
    console.log('Reservations table created or already exists.');

    await db.query(createRatingTable);
    console.log('Ratings table created or already exists.');

    // returns an error message, or null 
    const adminError = await createFirstAdmin();
    if (adminError) {
      console.error('error creating the first admin :(', adminError);
      process.exitCode = 1;
      await db.end();
      return;
    }

    app.listen(process.env.PORT, () => {
      console.log(`server is running on port ${process.env.PORT} :)`);
    });
  } catch (error) {
    console.error('error initializing the database :(', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();