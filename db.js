const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: true
}); // configs

// users table: admins, students, organisations
const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'student', 'organisation') NOT NULL,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
)`;

// events table: created by organisations, approved by admins
const createEventTable = `CREATE TABLE IF NOT EXISTS EVENTS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORGANISATION_ID INT NOT NULL,
        TITLE VARCHAR(255) NOT NULL,
        DESCRIPTION TEXT NOT NULL,
        CATEGORY ENUM('Workshop', 'Sports', 'Social', 'Academic', 'Cultural', 'Other') NOT NULL,
        LOCATION VARCHAR(255) NOT NULL,
        START_TIME DATETIME NOT NULL,
        END_TIME DATETIME NOT NULL,
        CAPACITY INT NOT NULL CHECK (CAPACITY > 0),
        STATUS ENUM('pending', 'approved', 'cancelled') NOT NULL DEFAULT 'pending',
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ORGANISATION_ID) REFERENCES USERS(ID) ON DELETE CASCADE
)`;

// reservations table: also stores attendance
// ATTENDED is NULL until the organisation marks it
const createReservationTable = `CREATE TABLE IF NOT EXISTS RESERVATIONS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        STUDENT_ID INT NOT NULL,
        EVENT_ID INT NOT NULL,
        ATTENDED BOOLEAN NULL DEFAULT NULL,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (STUDENT_ID) REFERENCES USERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (EVENT_ID) REFERENCES EVENTS(ID) ON DELETE CASCADE,
        UNIQUE (STUDENT_ID, EVENT_ID)
)`;

// ratings table: one rating per student per event
const createRatingTable = `CREATE TABLE IF NOT EXISTS RATINGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        STUDENT_ID INT NOT NULL,
        EVENT_ID INT NOT NULL,
        RATING INT NOT NULL CHECK (RATING BETWEEN 1 AND 5),
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (STUDENT_ID) REFERENCES USERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (EVENT_ID) REFERENCES EVENTS(ID) ON DELETE CASCADE,
        UNIQUE (STUDENT_ID, EVENT_ID)
)`;

module.exports = {
    db,
    createUserTable,
    createEventTable,
    createReservationTable,
    createRatingTable
};