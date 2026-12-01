const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createEventTable,
  createReservationTable,
  createRatingTable } = require('./db.js');

const bcrypt = require('bcrypt');
const { sanitizeInput, validatePassword } = require('./utils/validators');
const dotenv = require('dotenv');
dotenv.config();

// creates the first admin account if no admin exists yet
async function createFirstAdmin() {
  const [admins] = await db.query("SELECT ID FROM USERS WHERE ROLE = 'admin'");

  if (admins.length > 0) {
    console.log('admin account already exists.');
    return;
  }

  const username = process.env.ADMIN_USERNAME;
  const email = sanitizeInput(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error('ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    throw new Error('admin password is not strong enough: ' + passwordError);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const query = `INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
    VALUES (?, ?, ?, ?)`;
  await db.query(query, [username, email, hashedPassword, 'admin']);

  console.log('first admin account created!');
}

async function startServer() {
  try {
    // order matters: USERS first because the other tables point to it
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    await db.query(createEventTable);
    console.log('Events table created or already exists.');

    await db.query(createReservationTable);
    console.log('Reservations table created or already exists.');

    await db.query(createRatingTable);
    console.log('Ratings table created or already exists.');

    await createFirstAdmin();

    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`server is running at http://${process.env.HOSTNAME}:${process.env.PORT} :)`);
    });
  } catch (error) {
    console.error('error initializing the database :(', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();