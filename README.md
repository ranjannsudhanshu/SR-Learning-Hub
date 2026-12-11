# SR Learning Hub

**A web-based learning platform maintained by Sudhanshu Ranjan**  
Part of the **SR CyberLabs** portfolio.

SR Learning Hub provides a centralized space for students to access learning materials and for administrators to manage student accounts, lessons, and support requests.

## Features

### Student area
- Student login with username and password.
- Public registration request form; new requests are reviewed by an administrator before an account is created.
- Student learning dashboard with lessons organized into sections.
- Video lesson playback for supported uploaded video files and supported YouTube/Vimeo links.
- Student profile viewing and profile updates.
- Enquiry and doubt-support form.

### Admin area
- Separate administrator login and protected admin routes.
- Dashboard for managing learning content and student accounts.
- Create and manage student accounts.
- Review student registration requests and approve them by creating student login credentials.
- Organize lessons by section and display order.
- Add, edit, view, and delete lesson content.
- Add video lessons using uploaded files or supported video links.
- Attach PDF notes/documents to lessons.
- View student enquiries.
- Update the administrator profile.

### Super Admin
- Separate Super Admin authorization.
- Create and manage administrator accounts.
- Prevent deletion of the currently signed-in Super Admin account and other Super Admin accounts through the admin-management screen.

## Technology stack

- **Runtime:** Node.js
- **Server:** Express 5
- **Views:** EJS, EJS-Mate
- **Database:** MongoDB with Mongoose
- **Authentication:** Express sessions and bcryptjs password hashing
- **Uploads:** Multer
- **Other:** dotenv, method-override

## Project structure

```text
SR-Learning-Hub/
├── app.js
├── modles/              # Mongoose models
├── views/               # EJS pages
├── public/              # Static assets and uploaded learning files
│   └── uploads/
│       ├── pdfs/
│       └── videos/
├── .env.example
├── package.json
└── package-lock.json
```

## Run locally

### Requirements
- Node.js 18 or newer
- npm
- A MongoDB database (local MongoDB or MongoDB Atlas)

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/ranjannsudhanshu/SR-Learning-Hub.git
   cd SR-Learning-Hub
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your local environment file:

   **Windows CMD**
   ```cmd
   copy .env.example .env
   ```

   **macOS / Linux**
   ```bash
   cp .env.example .env
   ```

4. Add your own values to `.env`:

   ```env
   MONGODB_URI=your_mongodb_connection_string
   SESSION_SECRET=your_long_random_secret
   PORT=5000
   ```

   `PORT` is optional; the application defaults to `5000`.

5. Start the application:

   ```bash
   npm start
   ```

   For development with Node's watch mode:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:5000](http://localhost:5000) in your browser (or use the port configured in `.env`).

## Upload limits and supported media

- Uploaded lesson videos: MP4, WebM, OGG/OGV; maximum 200 MB.
- Uploaded PDF notes: PDF; maximum 25 MB.
- External video links: supported YouTube and Vimeo URLs are converted to embedded playback where recognized.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `SESSION_SECRET` | Yes | Long, random secret used to sign session cookies |
| `PORT` | No | HTTP port; defaults to `5000` |
| `NODE_ENV` | No | Set to `production` when deploying in production |

## Security notes

- Never commit `.env`, MongoDB credentials, or session secrets.
- Use a unique, long, random `SESSION_SECRET`.
- Configure MongoDB network access and database users with least privilege.
- Use HTTPS in production.
- Uploaded files are stored under `public/uploads/`; configure persistent storage and backups for deployments where the application filesystem is ephemeral.
- A database credential was present in an earlier source-history revision. Rotate any credential that may have been exposed; removing a secret from the latest file does not remove it from Git history.
- Review the applicable upstream license and attribution obligations before redistributing adapted portions of the codebase.

## Project links

- **GitHub:** [SR-Learning-Hub](https://github.com/ranjannsudhanshu/SR-Learning-Hub)
- **LinkedIn:** [Sudhanshu Ranjan](https://www.linkedin.com/in/ransudhanshuu)
- **Portfolio:** [SR CyberLabs](https://sr-cyber-labs.vercel.app)

---

© SR Learning Hub · Maintained by Sudhanshu Ranjan


## Project Screenshot

![SR Learning Hub Student Dashboard](public/images/student-dashboard.webp)
