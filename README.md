# BlockCAD

BlockCAD is a browser-based 3D editor where children build models from simple shapes, save their projects, and export them as STL files for 3D printing. It is a full-stack app with a React frontend and a Node/Express backend, built by Team 3 of the Code the Dream practicum.

## 🚀 Live Demo

- **Frontend Live Site:** https://blockcad-frontend.onrender.com
- **Backend API:** https://blockcad-backend.onrender.com (health check: `/api/health`)
- **Frontend Repo:** `/frontend`
- **Backend Repo:** `/backend`

> The apps run on free hosting plans, so the first request after a pause can take up to a minute while they wake up.

## 🧠 Problem Statement

Children aged 10 to 14 like making things, and many want a physical copy of what they design. Professional CAD tools are too complex for them, and most simple tools never lead to a real object.

- **Who is it for?** Child designers (10 to 14) and the adults who help them print.
- **What pain point does it address?** Building a 3D model should feel like playing with blocks, and getting it printed should not need expert knowledge.
- **Why does it matter?** Turning an idea into something you can hold is motivating, and BlockCAD makes that path short: build, save, export, print.

## 🎯 Features

- User accounts: register, log in, log out
- A 3D editor with six shapes: cube, sphere, cylinder, cone, pyramid and torus
- Move, rotate and scale shapes, change their colour, delete them (with a confirmation)
- Save projects, list and search them, open them again, update and delete them
- Each user sees only their own projects
- **Export STL:** download the design as a binary `.stl` file, built in the browser from what is on screen (1 editor unit = 10 mm, resting on the print bed)
- Protected API routes, validation of saved designs, and friendly error messages

## 📸 Screenshots

_Add screenshots or GIFs of key features here (the editor, My Projects, the Export STL dialog, a printed model)._

## 🛠️ Tech Stack

### Frontend

- React 19 and TypeScript
- Vite
- three.js (3D view and STL export)
- Zustand (state), react-router, react-hook-form
- CSS
- MSW (a fake backend for development and browser tests)

### Backend

- Node.js and Express 4
- TypeScript
- JSON Web Tokens (login) and bcryptjs (password hashing)
- REST API

### Database

- PostgreSQL on Neon for users
- MongoDB (Mongoose) on Atlas for projects

### Tooling

- Git, GitHub and Jira
- dotenv (environment variables)
- ESLint
- Vitest (frontend tests), node:test (backend tests), Playwright (browser and API tests)
- Render for hosting

## 📁 Project Structure

```
project-root/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── utils/        (shape geometry and STL export)
│   │   ├── types/
│   │   ├── mocks/        (fake backend for development)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── errors/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── validation/
│   │   ├── services/
│   │   ├── db/           (database setup scripts)
│   │   └── app.ts
│   ├── server.js
│   └── package.json
│
├── tests/                (Playwright browser and API tests, see tests/README.md)
├── documentation/        (API documentation, Git and Jira workflow)
└── README.md
```

## ⚙️ Setup & Installation

### Prerequisites

- Node.js (20.19 or newer)
- npm
- A PostgreSQL database (for example a free Neon project)
- A MongoDB database (for example a free Atlas cluster)

### Backend Setup

```bash
cd backend
npm install
npm run db:setup
npm run dev
```

`npm run db:setup` creates the users table once; it is safe to run again.

Create a `.env` file inside the `backend` folder (use `.env.example` as a guide, and never commit the real file):

```env
PORT=8080
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
POSTGRES_URI=your_postgres_connection_string
JWT_SECRET=a_random_secret_of_at_least_32_characters
```

Backend runs on: http://localhost:8080

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Optional `.env.local` inside the `frontend` folder:

```env
# Where the API is (default: http://localhost:8080/api)
VITE_API_URL=http://localhost:8080/api
# Use the built-in fake backend instead of the real one (no database needed)
VITE_USE_MOCKS=true
```

Frontend runs on: http://localhost:5173

With `VITE_USE_MOCKS=true`, register any account first, then log in. The fake accounts live in memory and disappear on reload.

## 🧪 Available Scripts

### Frontend

```bash
npm run dev       # development server
npm run build     # type-check and build into dist/
npm run preview   # serve the built app
npm run lint
npm test          # Vitest
```

### Backend

```bash
npm run dev       # development server with reload
npm run build     # compile TypeScript into dist/
npm start         # run the compiled app
npm test          # backend tests (no database needed)
npm run db:setup  # create the users table
```

### Browser and API tests

See [`tests/README.md`](tests/README.md) for the Playwright tests (`npm run test:browser` and `npm run test:api` inside `tests`).

## 🔐 API Overview

### Example Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/user
GET    /api/projects          (list, with name search)
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
GET    /api/health
```

Project routes need a login token (`Authorization: Bearer <token>`). Errors always look like:

```json
{ "error": { "code": "...", "message": "..." } }
```

The full details are in [`documentation/API_Documentation.md`](documentation/API_Documentation.md).

## 🤝 Team & Collaboration

### Team Members

- @AnnetKo-art
- @AshCherr96
- @IrynaPiatnochka
- @Hlimbachiya1
- @kelliwisethebrave

### Workflow

- Jira for task tracking, GitHub for code
- One branch and one pull request per ticket, with the Jira key in the branch name
- Pull requests go into `dev`, with two approvals required
- `dev` is merged into `main` for releases, and `main` is deployed

See [`documentation/Git Jira Workflow.md`](documentation/Git%20Jira%20Workflow.md).

## 🧩 Development Process

- Sprint-based workflow with Jira tickets and epics
- Backend API built and tested before frontend integration, with a fake backend (MSW) so the frontend could be built in parallel
- MVP defined early: accounts, the editor, saving projects, STL export
- Incremental features, each reviewed in its own pull request

## 📌 Known Issues / Limitations

- No update or delete for user accounts, and no autosave: the user saves by hand
- STL files carry no colours, so a print uses one filament colour
- Shapes that do not touch print as separate pieces, and there is no warning for floating or very thin parts yet
- No copy or duplicate button for shapes, and no typed position or rotation values
- Free hosting sleeps when idle, so the first request can be slow
- The API allows 100 requests per 15 minutes per visitor
- The frontend bundle is large (mostly three.js), so the first load takes a moment

## 🛣️ Future Improvements

- Warnings for floating and thin parts before export
- 3MF export with colours
- Duplicate shapes and numeric position, rotation and size fields
- Autosave
- Account settings (change name, email, password, delete account)
- Split the frontend bundle to load faster

## 🙌 Acknowledgments

- Mentors: @jamieBort, @AngelAstorga, @OlenaTere
- Instructors: @frankstepanski
- Open-source libraries and tools

## 📄 License

This project is for educational purposes only.
