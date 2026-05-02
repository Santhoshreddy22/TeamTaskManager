# Team Task Manager

A MERN stack web app for creating projects, assigning tasks, and tracking team progress with Admin and Member roles.

## Features

- Signup and login with JWT authentication
- Role-based access control for Admin and Member users
- Project and team member management
- Task creation, assignment, due dates, and status tracking
- Dashboard with task status counts and overdue work
- REST API with MongoDB relationships and validation

## Tech Stack

- MongoDB + Mongoose
- Express.js + Node.js
- React JSX + Vite
- JWT + bcryptjs

## Local Setup

```bash
npm run install:all
cp server/.env.example server/.env
npm run dev
```

Update `server/.env` with your MongoDB connection string and JWT secret.

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000`

## Railway Deployment

1. Push this repo to GitHub.
2. Create a MongoDB database using Railway, MongoDB Atlas, or another Mongo provider.
3. Create a Railway service from the GitHub repo.
4. Add these environment variables:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
NODE_ENV=production
CLIENT_ORIGIN=https://your-railway-domain.up.railway.app
```

5. Railway should use:

```bash
npm run build
npm start
```

The Express server serves the built React app in production.

## Demo Accounts

Create users from the signup screen. The first user in a fresh database is automatically created as Admin. Later users are Members unless an Admin promotes them through the team page.
