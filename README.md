# UniVerse Backend

UniVerse is a web application that allows university students to browse university events, reserve places, cancel their reservations and rate events they have attended. Organisations can create and manage events, view reservations, mark attendance and see ratings submitted by students without knowing who submitted them.

The admin is responsible for creating and managing all user accounts. They can also approve, cancel and delete events. There is no public sign-up option, as students and organisations must have their accounts created by the admin.

The backend was built using Node.js, Express and MySQL. It follows the MVC structure, where routes handle incoming requests, middleware checks authentication and permissions, controllers handle the main operations, and models communicate with the database. All data is exchanged in JSON format. Authentication is handled using JWTs stored in HttpOnly cookies, and access to different features depends on the user's role: admin, student or organisation.

The frontend repository is available here: https://github.com/goudizahran/UniVerse-frontend, and the live API is available here: https://universe-backend-production-00ea5171.up.railway.app, the live website is available here: https://universe-frontend-production-b098f3af.up.railway.app

## Third Party Plugins

The project uses several third-party packages:

- **express**: used to build the server and handle API routes
- **mysql2**: handles the connection to the MySQL database
- **bcrypt**: hashes passwords before storing them
- **jsonwebtoken**: creates and verifies authentication tokens
- **cookie-parser**: reads cookies from incoming requests
- **cors**: allows the frontend to communicate with the backend
- **dotenv**: loads environment variables from the `.env` file
- **express-rate-limit**: limits how many requests can be sent, with stricter limits on login attempts and reservations

## How to run the project locally

To run the project locally, you first need to install Node.js and MySQL. Clone the repository and open the project folder in a terminal, then run `npm install` to install the required packages. Next, open MySQL Workbench and create the database by running `CREATE DATABASE universe;`. Copy the `.env.example` file and rename the copy to `.env`. You will need to add your MySQL connection details, a JWT secret, the username, email and password for the first admin account, and the address the frontend will be opened at (`FRONTEND_URL`).

Once everything is configured, run `node server.js` to start the backend. The database tables and the first admin account will be created automatically. The API will then be available at `http://localhost:5000`, and you can log in using the admin details you added to the `.env` file by sending a POST request to `/auth/login`.

## Main API Routes

The `/auth` routes are available to everyone and handle login and logout. The `/users` routes are restricted to the admin, who is responsible for managing user accounts. The `/events` routes are used by students, organisations and the admin, depending on the specific operation. The `/reservations` routes are used by students to manage their reservations. Finally, the `/ratings` routes allow students to submit ratings, while organisations and the admin can view them.