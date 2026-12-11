# SR Learning Hub

**Maintained by Sudhanshu Ranjan**  
Part of the SR CyberLabs portfolio.

SR Learning Hub is an online learning platform project being adapted and developed with a focus on student learning and administrative content management.

> **Source and license notice:** This repository was adapted from an existing EduStar codebase. The original upstream source and license must be verified, and required attribution and permission must be preserved. This repository does not claim that the inherited code was originally written by the current maintainer.

## Technology stack

- Node.js
- Express 5
- EJS and EJS-Mate
- MongoDB with Mongoose
- Express sessions

## Run locally

1. Install Node.js 18 or newer.
2. Copy the example environment file:
   ```cmd
   copy .env.example .env
   ```
3. Install dependencies:
   ```cmd
   npm install
   ```
4. Configure `MONGODB_URI` and a long, random `SESSION_SECRET` in `.env`.
5. Start the app:
   ```cmd
   npm start
   ```
6. Open `http://localhost:5000`.

Never commit `.env`, database credentials, or session secrets. A database credential was previously present in the source history; rotate that credential because removing it from the latest file does not erase it from Git history.

## Planned development roadmap

- Student and administrator authentication
- Admin-managed student accounts
- Course and lesson management
- Student learning progress
- Responsive student and admin dashboards
- Server-side authorization and secure session handling

These are planned improvements; they should not be treated as already completed features.

## Project links

- GitHub: https://github.com/ranjannsudhanshu/edu_star
- Developer profile: https://www.linkedin.com/in/ransudhanshuu
- Portfolio: https://sr-cyber-labs.vercel.app

---
© SR Learning Hub · Maintained by Sudhanshu Ranjan
