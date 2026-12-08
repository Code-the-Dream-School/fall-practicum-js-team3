# BlockCAD tests

Automated tests for BlockCAD, written with [Playwright](https://playwright.dev) and TypeScript. There are two kinds:

- **Browser tests**. Playwright opens the real app in Chromium and acts like a user: it opens pages, types, clicks and checks what is on the screen. They use a fake backend (MSW), so you do **not** need the real backend, a database or a `.env` file.
- **API tests for authentication and projects**. Playwright sends real requests to **your own local backend** and checks the answers. No browser window opens. They need the backend, your own database and a test user (see "API tests (authentication and projects)" below).

## Before you start

- **Node.js and npm.** The team uses Node.js v24. The project does not state a required version.
- **Git.**
- **Free disk space for Chromium.** `npx playwright install chromium` needs about 700 MB on disk (measured on Windows with the current Playwright version, so it can differ a little on other systems). It is installed once, outside the project folder.
- **Windows only:** run `git config core.longpaths true` once, because the Jira branch names are very long.

## Quick start: run the browser tests

Start in the repository root (the folder that contains `frontend/`, `backend/` and `tests/`). Stop `npm run dev` first if it is running, because the tests start their own copy of the frontend on port 5173.

```bash
cd frontend
npm ci
cd ../tests
npm ci
npx playwright install chromium
npm run test:browser
```

Expected result: every test passes. The last line says `passed` and there are no failed tests.

### Checkpoints for the browser tests

- [ ] `node --version` prints a version.
- [ ] Nothing else uses port 5173 (stop `npm run dev` if it is running).
- [ ] `npm ci` finished without errors in `frontend/` and in `tests/`.
- [ ] `npx playwright install chromium` finished without errors.
- [ ] `npm run test:browser` ends with all tests passed and none failed.

## Running the browser tests

Run all commands in the `tests` folder. Stop `npm run dev` first, because the tests start their own copy of the frontend.

Run all tests (no window opens):

```bash
npm run test:browser
```

Run one file:

```bash
npm run test:browser -- auth-browser
npm run test:browser -- landing-browser
npm run test:browser -- projects-browser
npm run test:browser -- editor-browser
npm run test:browser -- save-project-browser
```

Run a group of tests, or one test, by name. `-g` runs only the tests whose name contains that text. Capital letters do not matter, and `|` combines several names:

```bash
npm run test:browser -- -g "My Projects search"
npm run test:browser -- -g "Saving a project|Save dialog|Editor after logout"
npm run test:browser -- -g "typing quickly"
```

The group names are "Protected pages", "Registration", "Login and logout" and "Form validation" (login and registration), "Landing page", "My Projects page states", "My Projects search", "Saving a project" and "Creating a project from My Projects" (My Projects), "Editor viewport", "Save dialog", "Editor after logout" and "Loading a project with unsaved changes" (editor), and "Saving projects" (saving).

Watch a test in a visible Chromium window. `--headed` opens the window, and `--workers=1` runs one test at a time so you can follow it:

```bash
npm run test:browser -- --headed --workers=1 -g "typing quickly"
```

Debug a test step by step. `--debug` opens the Playwright Inspector. Press **F10** to run the next step and **F8** to run to the end of the test:

```bash
npm run test:browser -- --debug --workers=1 -g "typing quickly"
```

Open the interactive UI with every test and a timeline:

```bash
npm run test:browser -- --ui
```

After a failed test, Playwright keeps a trace. Open it with `npx playwright show-trace <path to trace.zip>`. The path is printed in the error message.

## What the browser tests check

### Login and registration (`auth-browser.spec.ts`)

- A visitor on `/` sees the landing page.
- A visitor on `/projects` is sent to `/login`.
- A visitor can create an account and sees "Account created. Please sign in."
- An email that already exists shows "This email is already registered."
- A registered user can log in and sees their name in the header.
- An unknown email shows "Email or password is incorrect."
- Log out returns to the landing page, and the Back button goes to `/login` and does not reopen the editor.
- A logged-in user can open My Projects from the header.
- After login, a user is returned to the protected page they asked for (for example `/projects`).
- After a 401 answer, the user is sent to `/login` and sees "Your session has expired. Please sign in again."
- Logging out and signing in as a different user replaces the previous session.
- The login form asks for the email and the password when they are empty.
- The register form shows the validation errors and stays on the page.

Not covered, because the fake backend cannot do it: a wrong password for an existing account (the mock accepts any password for a registered email), and staying logged in after a page reload (the mock forgets its accounts on reload).

### My Projects and saving (`projects-browser.spec.ts`)

- **Page header**: the browser title is "BlockCAD" on both the projects page and the editor; the avatar shows the user's initials (for example "AC" for Ashley Cherry), also on a narrow phone screen and in the editor.
- **Creating a project** (group "Creating a project from My Projects"): the Create new project button starts a new design ("Untitled project") after a saved project was opened; the "Create your first project" button in the empty state starts a new design.
- **Page states** (group "My Projects page states"): loading, then the 12 sample projects, newest first; an empty list (the heading "Make room for your next big idea" and a "Create your first project" button); a server error (message and Try again button, and Try again loads the projects); an expired session (401) sends the user to the login page.
- **Search** (group "My Projects search"): letter case (`rob`, `ROBOT`, `Rob`), spaces around the text, a part from the middle of a name, special characters `&` and `'`, Cyrillic text in lower and upper case, no results (the heading "No projects found"), Clear search, deleting the text with Backspace, and the debounce (typing quickly sends only one request).
- **Saving** (group "Saving a project"): a project saved in the editor appears first in My Projects.

### Editor (`editor-browser.spec.ts`)

- **Editor viewport** (group "Editor viewport"): the interactive canvas shows without the debug overlay or the hello request, adding a Cube shows "Unsaved changes", and the Rotate tool can be switched on; the WebGL error shows when the renderer cannot initialize.
- **Save dialog** (group "Save dialog"): an empty name shows "Please enter a project name."; a name of 101 characters shows "Project name must be at most 100 characters."; Cancel closes the dialog and saves nothing; Escape closes the dialog; when the server fails, a message appears in the dialog, and saving again works after the problem is gone.
- **Logout** (group "Editor after logout"): after logging out and signing in again through the landing page, the editor has no "Unsaved changes" left, so the design store is reset on logout.
- **Legacy blocks**: a saved project whose blocks have no rotation loads without page errors; when it is saved, blocks without a rotation get the default rotation (0, 0, 0) and blocks with a rotation keep it, and saving again gives the same result.
- **Loading a project with unsaved changes** (group "Loading a project with unsaved changes"): loading another project does not show a second warning; loading the same project restores its saved design and status; canceling the Load dialog keeps the unsaved changes; the browser Forward button asks before discarding changes after loading a project.

### Landing page (`landing-browser.spec.ts`)

- **Page content** (group "Landing page"): a visitor sees the headline, the top bar and the footer.
- **Navigation**: Log in in the top bar opens the login page; Sign up in the top bar opens the registration page; Start building opens the registration page; About scrolls to the About section and Create account opens the registration page; the logo scrolls back to the top of the page.
- **Scrolling**: the landing page can be scrolled with the mouse wheel.

### Saving projects (`save-project-browser.spec.ts`)

- **Create and update** (group "Saving projects"): saving creates a project when the editor has no saved project yet; saving a project that was opened updates it instead of creating a duplicate.
- **Expired session**: after a session expires, the unsaved design is kept and the user returns to the editor after signing in again; when a different user signs in, the unsaved design is not restored.
- **Save failures**: after a 400, 404, 413 or 500 answer, or a network error, a clear message appears, the "Retry save" button is shown, and the design is kept ("Unsaved changes"). The fake backend fails when the project is saved with a special name such as `SIMULATE_ERROR_500`.
- **Leaving with unsaved changes**: the page asks before leaving with unsaved design changes; accepting the warning discards the changes and navigates; after accepting, the user can reopen the saved project without another prompt.

## How the browser tests work

- The frontend runs with `VITE_USE_MOCKS=true`. This turns on MSW (Mock Service Worker), a fake backend inside the browser. Playwright starts the frontend automatically (`webServer` in `playwright.browser.config.ts`) on port 5173.
- The browser config runs only files whose name ends with `-browser.spec.ts`. The browser tests are in `tests/tests/`: `auth-browser.spec.ts`, `landing-browser.spec.ts`, `projects-browser.spec.ts`, `editor-browser.spec.ts` and `save-project-browser.spec.ts`.
- The fake accounts and projects live in memory and are emptied on every page load or reload. So each test that needs a logged-in user registers its own account first (for example with `registerAndSignIn`) and then only clicks links. It never reloads the page or opens a URL directly after signing in. Because of that, the tests do not depend on each other and can run in any order.
- Playwright's own request interception (`page.route`) does not see requests that the mock service worker answers. So the error, empty and expired-session answers are faked inside the page by replacing `window.fetch`. The replacement only changes requests whose URL contains `/api/projects`.
- The search debounce is tested by counting the requests (`startCountingProjectsRequests` and `projectsRequestCount` in `projects-browser.spec.ts`), not by waiting a fixed time.
- The 3D shapes are drawn on a canvas (WebGL), which Playwright cannot read. So the tests check the page around it: the sidebar, the status text and the dialogs.

### Shared helpers (`browser-helpers.ts`)

These helpers are used by `projects-browser.spec.ts` and `editor-browser.spec.ts`, from `tests/tests/browser-helpers.ts`. `auth-browser.spec.ts` and `save-project-browser.spec.ts` keep their own copies of the register and sign-in steps and import only one helper each, and `landing-browser.spec.ts` needs none:

- `uniqueEmail()`: a new email for every call, so tests never depend on each other.
- `registerAccount(page, email, name)`: opens the register page and creates an account (`name` is optional and defaults to `TEST_NAME`).
- `signIn(page, email)`: signs in and waits for the editor page (`/editor`).
- `registerAndSignIn(page)`: creates an account, signs in and returns the email.
- `fakeProjectsAnswer(page, status, body)`: makes the projects requests answer with the given status and body.
- `restoreProjectsAnswer(page)`: puts the normal mock answer back.

The file also exports the constants `TEST_NAME`, `TEST_PASSWORD` and `GREETING`. Playwright does not run `browser-helpers.ts` as a test, because the config runs only files that end with `-browser.spec.ts`.

## API tests (authentication and projects)

> **Before you begin:** the API tests need your **own Neon (Postgres) database**, and a MongoDB that the backend can connect to. The browser tests need neither. Check that you have a Neon database before you start this section.

These tests cover register, login, logout, the current user and the projects endpoints (list, search, create, read, update, delete). They send real HTTP requests to **your own local backend** and check the answers. No browser window opens. They are in `tests/tests/auth-api.spec.ts`, `tests/tests/auth-register-api.spec.ts` and `tests/tests/projects-api.spec.ts` (shared setup helpers are in `tests/tests/api-helpers.ts`).

The tests never use a shared server or anyone else's database. You need:

- The backend running on your computer on port **8080**. The tests call `http://localhost:8080/api`.
- Your own Postgres database. A free [Neon](https://neon.tech) account is enough.
- A MongoDB database that the backend can connect to. The backend does not start without it. The authentication tests do not use it, but the projects tests save their projects in it and delete them afterwards. 
- The `users` table in your Postgres database (step 2).
- A test user in your Postgres database (step 4). **Without it, 3 tests fail with 401.**

Use two terminals. **Terminal 1** runs the backend and stays open. **Terminal 2** is used for creating the test user and for running the tests.

### 1. Backend settings (once)

Copy `backend/.env.example` to `backend/.env` and fill in the values:

- `POSTGRES_URI`: your Neon connection string.
- `MONGO_URI`: the connection to your MongoDB. For a MongoDB running on your computer the example value `mongodb://localhost:27017/blockcad` works. You can also use the connection string of a free MongoDB Atlas cluster.
- `JWT_SECRET`: any random text of at least 32 characters.
- `PORT=8080`: the example file says 5000, but the API tests call port 8080, so change it.
- `CLIENT_ORIGIN=http://localhost:5173`

`.env` is private and ignored by Git. **Never commit it, and never paste real values (connection strings, passwords, secrets) into a PR, an issue or Slack.**

### 2. Create the users table (once)

In Terminal 1, from the repository root:

```bash
cd backend
npm ci
npm run db:setup
```

`npm run db:setup` connects to the database from `POSTGRES_URI` and creates the `users` table if it is missing. It is safe to run again, so you do not need to check whether your database is new. Run it before the tests.

### 3. Start the backend (Terminal 1)

In Terminal 1, in the same `backend` folder:

```bash
npm run dev
```

Wait for `MongoDB connected` and then `Server running on http://localhost:8080`, and keep this terminal open. The server starts listening only after MongoDB is connected. If MongoDB is not reachable, the terminal prints `MongoDB connection error: connect ECONNREFUSED ...:27017` and the server does not start (see Troubleshooting).

### 4. Create the test user (once)

The login, logout and current-user tests use a fixed user: `test-user@example.com` with the password `TestPassword123`. **It must exist before you run the API tests.** Without it, 3 tests fail with 401. That looks like a bug, but it only means the user is missing.

Create it through the real register endpoint in Terminal 2, after the backend has started.

Git Bash, macOS and Linux:

```bash
curl -s -w ' <- status %{http_code}\n' -X POST http://localhost:8080/api/auth/register -H 'Content-Type: application/json' -d '{"name":"test-user","email":"test-user@example.com","password":"TestPassword123"}'
```

You should see the new user and `status 201`. If you see `409` (`USERNAME_ALREADY_TAKEN`), the user already exists, which is fine.

Git Bash on Windows: use single quotes as shown. Double quotes together with `!` in a password cause "event not found". That is why the test password has no `!`.

Windows PowerShell: `curl` is only an alias for another command there, and the line above fails. Use `Invoke-RestMethod` instead:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/register -ContentType 'application/json' -Body '{"name":"test-user","email":"test-user@example.com","password":"TestPassword123"}'
```

You should see the new user (`id`, `name` and `email`). An error that mentions `409` or `Conflict` means the user already exists, which is fine.

### 5. Install the tests (once)

In Terminal 2, in the `tests` folder. The browser tests and the API tests share the same `tests/` folder and the same Chromium. If you already ran the two commands below for the browser tests (quick start), do not run them again.

```bash
npm ci
npx playwright install chromium
```

### 6. Run the API tests

The backend from step 3 must be running in Terminal 1. Run all commands in the `tests` folder (Terminal 2).

```bash
npx playwright test
```
You can also run `npm run test:api`. It is a shortcut for the same command (the script in `tests/package.json` runs `playwright test`), just like `npm run test:browser` is the shortcut for the browser tests.

Expected result: every test passes, and the last line says `passed` with no failed tests.

**Rate limit:** the backend allows **100 requests per 15 minutes** from one computer, and a full run of the API tests uses more than 70 of them. Restart the backend (Terminal 1: Ctrl+C, then start it again) before each full run, because this resets the counter. Without a restart, a second full run in a row can fail with status 429.

This command runs only the API tests. The browser tests are a separate run: `npm run test:browser` (no backend needed).

Optional, only when you need them:

```bash
npx playwright test auth-register-api            # one file
npx playwright test -g "without a body"          # tests whose name contains the text
npx playwright test --workers=1                  # one test at a time, easier to debug
npx playwright show-report                       # open the HTML report (Ctrl+C to stop)
```

### Checkpoints for the API tests

- [ ] You have your own Neon database.
- [ ] `backend/.env` exists with your own `POSTGRES_URI` and `MONGO_URI`, a `JWT_SECRET` of at least 32 characters, `PORT=8080` and `CLIENT_ORIGIN`. It is not committed.
- [ ] Your MongoDB is running or reachable.
- [ ] Terminal 1: `npm run db:setup` in `backend/` finished without errors.
- [ ] Terminal 1: `npm run dev` in `backend/` prints `MongoDB connected` and `Server running on http://localhost:8080`, and the terminal stays open.
- [ ] Terminal 2: the register command from step 4 created the test user (`status 201` with `curl`, or `409` if it already exists).
- [ ] Terminal 2: `npx playwright test` ends with all tests passed and none failed.


### What the API tests check

- **Register** (`POST /api/auth/register`): success 201 without the password in the answer; a duplicate email gives 409 `EMAIL_ALREADY_REGISTERED`; a duplicate name gives 409 `USERNAME_ALREADY_TAKEN`; an invalid email gives 422; a too short password gives 422; no body gives 400 `INVALID_REQUEST`; a newly registered user can log in.
- **Login** (`POST /api/auth/login`): success 200 with a token and the user, without the password hash; an unknown email gives 401 `INVALID_CREDENTIALS`; a wrong password gives 401 `INVALID_CREDENTIALS`; no password gives 422 `VALIDATION_ERROR`.
- **Logout** (`POST /api/auth/logout`): a valid token gives 204; no token gives 401 `UNAUTHENTICATED`.
- **Current user** (`GET /api/auth/user`): a valid token gives 200; no token gives 401; an invalid token gives 401.
- **Projects list and search** (`GET /api/projects`): no token gives 401 `UNAUTHENTICATED`; a token gives 200 with `projects` and `pagination` (without `design`); another user does not see your projects; search finds a part of a name, ignores letter case, returns an empty list when nothing matches, and treats only spaces as no filter; the special characters `. ( ) * ? \` are searched as plain text (no 500 error); a repeated `search` parameter gives 400 `VALIDATION_ERROR`.
- **Projects create, read, update and delete** (`/api/projects`): create gives 201 (no token gives 401; an empty name, a name of 101 characters or a missing `design` give 400 `VALIDATION_ERROR`; a name of 100 characters is accepted); read gives 200 with the design; update saves the new name (an empty name gives 400, a malformed id gives 400, an unknown id gives 404 `PROJECT_NOT_FOUND`); delete gives 204 and the project is gone (an unknown or malformed id gives 404 `PROJECT_NOT_FOUND`).
- **Isolation between users**: another user gets 404 `PROJECT_NOT_FOUND` when reading, updating or deleting your project, and your project stays unchanged.

Good to know about the backend:

- The backend checks the **name before the email**. If both are already used, the answer is `USERNAME_ALREADY_TAKEN`. So each duplicate test duplicates only one field.
- Errors have the form `{ "error": { "code": "...", "message": "..." } }`.
- A project needs a `design` object with `version: 1`, for example `{ "version": 1, "blocks": [] }`. Without it, create answers 400 `VALIDATION_ERROR`.
- The projects list ignores `limit`, `offset` and `sort`: it always returns the first 20 projects, newest first. The tests do not cover them.
- Emails are saved in lowercase, and a new login does not cancel older tokens.
- Not covered yet (register): a name longer than 50 characters, a password longer than 72 bytes, and a missing name or email.
- Not covered yet by these API tests (projects): updating a design that contains real blocks, the size limit of 1 MB (413), and the limit of 500 blocks (409 `SHAPE_LIMIT_REACHED`). The backend unit tests in `backend/` cover the 1 MB and 500-block limits.

### Cleaning up test data

Every full run of the API tests adds a few users to your Postgres database. Their names start with `pw-`, `owner-`, `other-`, `crud-owner-` or `crud-other-`. You can delete these users whenever you like. This does not delete `test-user`. The projects tests delete their own projects from MongoDB at the end, so there is nothing to clean up there.

1. Open the Neon website and the project whose connection string you put in `POSTGRES_URI`.
2. Open **SQL Editor** in the left menu.
3. Look at the rows first:

   ```sql
   SELECT username FROM users WHERE username LIKE ANY (ARRAY['pw-%', 'owner-%', 'other-%', 'crud-owner-%', 'crud-other-%']);
   ```

4. If the list looks right, delete them:

   ```sql
   DELETE FROM users WHERE username LIKE ANY (ARRAY['pw-%', 'owner-%', 'other-%', 'crud-owner-%', 'crud-other-%']);
   ```

## Writing a new test

The file name decides which kind of test it is:

- A file ending with `-browser.spec.ts` is a browser test. It runs with `npm run test:browser`.
- Any other `*.spec.ts` file in `tests/tests/` is an API test. It runs with `npx playwright test`. Name it like the existing ones, for example `projects-api.spec.ts`.

A browser test saved without `-browser` in its name would run with the API tests and fail, so check the name first.

### A new browser test

1. Put it in the file for that part of the app, or make a new file that ends with `-browser.spec.ts`. Playwright picks it up automatically.
2. Import the shared helpers: `import { registerAndSignIn } from './browser-helpers';`
3. Register a new account at the start of the test with `await registerAndSignIn(page);`
4. Find things like a user would: `getByRole`, `getByLabel`, `getByText`. Avoid CSS selectors. Some texts appear more than once on a page (for example "Create account" is a link, a heading and a button), so include the role.
5. Do not use `sleep` or `waitForTimeout`. Wait for something the user can see, for example `await expect(...).toBeVisible()`.
6. Give the test a name that says what is checked and what is expected.
7. Check that your test can fail: change one expected text, run the test, see it fail, then undo the change. A test that cannot fail is not useful.

### A new API test

1. Use the `request` fixture and keep the test independent from the others.
2. For a new user, use `createUser()` from `api-helpers.ts` (it registers, logs in, and checks both answers), or create a unique name and email (see `newUser()` in `auth-register-api.spec.ts`).
3. For an endpoint that needs a login, log in first and then send ``headers: { Authorization: `Bearer ${token}` }``.
4. Name the test after the result, for example `register with an invalid email returns 422 VALIDATION_ERROR`.
5. The older spec files start with `const API_URL = 'http://localhost:8080/api'`; the newer ones import `API_URL` from `api-helpers.ts`.
6. Check the status of every setup request (register, login, create project), so a broken setup fails with a clear message. The helpers in `api-helpers.ts` do this for you.
7. The backend allows 100 requests per 15 minutes, so create users and projects once per `describe` block (in `beforeAll`) and share them, as `projects-api.spec.ts` does.

## Troubleshooting

Browser tests:

- `Port 5173 is already in use`: stop `npm run dev` (or any other app on 5173) and run the tests again.
- `Executable doesn't exist` or browser not found: run `npx playwright install chromium`.
- A test times out on the first run, while the frontend is still starting (for example the loading message): run the tests again, or use fewer workers: `npm run test:browser -- --workers=2`. A slow first start of the frontend can be the reason.
- After a failed run the terminal keeps printing `Serving HTML report at http://localhost:9323. Press Ctrl+C to quit.`: press Ctrl+C, or run with `--reporter=line` so no report server starts: `npm run test:browser -- --reporter=line` (for the API tests: `npx playwright test --reporter=line`).
- A test passes alone but fails with the others: check that it registers its own account and does not use data from another test.
- `No tests found` with `-g`: the text does not match a test name. Check the spelling and the quotes.
- The test is too fast to follow: use `--headed --workers=1`, or `--debug`.

API tests:

- `ECONNREFUSED` or connection errors from the tests: the backend is not running on port 8080. Check Terminal 1, and check that `backend/.env` has `PORT=8080` (the example file says 5000).
- Terminal 1 prints `MongoDB connection error: connect ECONNREFUSED 127.0.0.1:27017` and the server does not start: your `MONGO_URI` points to a MongoDB on your own computer, and none is running. Start your local MongoDB, or put the connection string of your MongoDB Atlas cluster in `MONGO_URI`.
- Login, logout or current-user tests fail with 401: the test user from step 4 is missing.
- Status 429: too many requests (rate limit). The backend allows 100 requests per 15 minutes from one computer, and a full run uses more than 70. Restart the backend (this resets the counter) or wait 15 minutes, and run again.
- Status 500 `INTERNAL_ERROR` from the backend: `backend/.env` is missing or wrong (database connection or `JWT_SECRET`).
- `npx` asks `Need to install the following packages: playwright` and `Ok to proceed? (y)`: you are in the wrong folder, where Playwright is not installed. Answer `n` and run `cd tests` first.
- The report shows old results: you ran with `--reporter=line`. Run `npx playwright test` and then `npx playwright show-report`.
- `Filename too long` on Windows: run `git config core.longpaths true`.