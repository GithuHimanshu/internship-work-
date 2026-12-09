# Gym Management System

This project is a small gym-management web app. It has two parts:

- **Frontend:** Next.js pages that people open in a browser.
- **Backend:** A FastAPI service that checks requests and reads or changes data in PostgreSQL.

The app has three account roles: **admin**, **trainer**, and **member**.

## What is in the project?

```text
backend/
  requirements.txt          Python packages
  venv/                     Local Python environment (created on your computer)
  src/
    main.py                 Starts the FastAPI app and connects its routers
    core/                   Settings, login checks, tokens, and permissions
    database/               SQLAlchemy engine and database sessions
    models/                 Database table definitions
    schemas/                Request and response validation
    routers/                HTTP API endpoints
    services/               Shared database and access rules
    alembic/                Database migration history
    alembic.ini              Alembic configuration
    .env.example             Example local backend settings
    create_admin.py          Creates the first admin account

frontend/
  app/                      Pages and route groups
  components/               Forms and dashboard UI
  api/                      API clients, request validation, and errors
  types/                    Shared frontend types
  lib/                      Shared utilities and validation helpers
  package.json              Frontend scripts and packages
```

The main database records are:

- `users`: login email, hashed password, role, and account status.
- `members`: member contact/profile details; may be linked to a user and a trainer.
- `trainers`: trainer profile details; may be linked to a user.

The database models are in `backend/src/models/`. Alembic creates and updates these tables from the migration files in `backend/src/alembic/versions/`.

## How the parts connect

```text
Browser
  -> Next.js frontend (usually http://localhost:3000)
  -> Axios API client (frontend/api/client.ts)
  -> FastAPI backend (usually http://127.0.0.1:8000)
  -> Router and permission checks
  -> SQLAlchemy database session
  -> PostgreSQL
```

For example, when an admin opens the member list:

1. The dashboard calls a function in `frontend/api/members.ts`.
2. Axios sends `GET /api/v1/members/` to the backend and adds the saved access token.
3. FastAPI matches the URL to a function in `backend/src/routers/member_router.py`.
4. The backend checks that the token is valid and that the user has permission to read all members.
5. SQLAlchemy asks PostgreSQL for the member records.
6. FastAPI validates and returns the response. The frontend checks its expected response shape and displays it.

The browser and API run on different local ports, so the backend allows the configured frontend addresses through CORS. The defaults are `http://localhost:3000` and `http://127.0.0.1:3000`.

## Login and permissions in plain words

1. **Member signup:** The signup form sends a name, phone, email, and password to `POST /api/v1/auth/register`. The backend validates the data, hashes the password, and saves a user account and member profile. Signup does not sign the person in automatically.
2. **Login:** `POST /api/v1/auth/login` checks the password. The backend returns a short-lived access token and sets a refresh token in an HttpOnly cookie.
3. **API requests:** The frontend keeps the access token in browser local storage and sends it as a Bearer token. Backend dependencies check the token, account status, role, and permissions before protected work.
4. **Refresh:** If a protected request returns 401, the frontend tries `POST /api/v1/auth/refresh` using the cookie, then retries the original request once.
5. **Logout:** `POST /api/v1/auth/logout` invalidates existing tokens for that account and clears the refresh cookie.

Public signup creates **member** accounts only. Create the first **admin** with `create_admin.py`. Admins can add trainers and manage gym records. Each admin is scoped to the members, trainers, plans, and subscriptions owned by that admin; trainers see only members assigned to them. A role controls both the dashboard a user sees and which API actions are allowed.

## Before you start

You need:

- Python 3.10 or newer.
- Node.js and pnpm (the frontend declares pnpm `12.23.0`).
- A running PostgreSQL database and its connection details.

Keep the backend and frontend running in **separate terminals** during local development.

## 1. Set up the backend

Run these commands from the project folder in PowerShell:

```powershell
Set-Location .\backend
py -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .\src\.env)) {
    Copy-Item .\src\.env.example .\src\.env
}
```

Open `backend/src/.env` and fill in the values for your local setup. At minimum, set:

- `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `DB_NAME` for PostgreSQL.
- `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`, each at least 32 characters long.
- `DB_SSLMODE` if your database provider requires SSL.

Generate separate strong token secrets rather than reusing a password:

```powershell
.\venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```

Run that command twice and put each result in a different secret setting. Do not commit `.env` or share its values.

`DATABASE_URL` is an optional full connection URL. The application uses it when present; otherwise it builds the URL from the `DB_*` settings. The individual `DB_*` settings are still required by the current settings class, so fill them in either way.

**Important:** Backend settings load `.env` from the current working directory. Run the next commands from `backend/src`, where `.env` is located:

```powershell
Set-Location .\src
..\venv\Scripts\python.exe -m alembic upgrade head
..\venv\Scripts\python.exe create_admin.py
```

The migration command creates or updates the database tables. The admin script asks for an email and password and saves the first admin account.

Start the backend from that same `backend/src` directory:

```powershell
..\venv\Scripts\fastapi.exe dev main.py
```

The backend should be available at `http://127.0.0.1:8000`. Open `http://127.0.0.1:8000/docs` to explore the API.

## 2. Set up the frontend

Open a second PowerShell terminal at the project folder:

```powershell
Set-Location .\frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`.

The frontend API client uses `http://127.0.0.1:8000` by default. To use a different backend, create `frontend/.env.local` and add:

```text
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Restart the frontend after changing `.env.local`.

## 3. Check that it is running

- Visit `http://127.0.0.1:8000/`. The backend should return a small JSON message with status `Running`.
- Visit `http://127.0.0.1:8000/docs`. The FastAPI API documentation should load.
- Visit `http://localhost:3000`. The frontend landing page should load.
- Sign in with the admin account created above to open the admin dashboard.

Database migrations require a working PostgreSQL connection. The protected `GET /api/v1/db-test` endpoint can also be used from the API docs with an admin access token.

## Main pages and API areas

| What you use | Frontend page | Main backend endpoints |
| --- | --- | --- |
| Sign up and sign in | `/signup`, `/login` | `POST /api/v1/auth/register`, `POST /api/v1/auth/login` |
| Account and session | Dashboard pages | `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` |
| Admin member management | `/admin`, `/admin/members` | `GET/POST /api/v1/members/`, `GET/PATCH/DELETE /api/v1/members/{id}`, `GET /api/v1/members/deleted`, `POST /api/v1/members/{id}/restore` |
| Member's own profile | `/member`, `/member/profile` | `GET/PATCH /api/v1/members/me` |
| Admin trainer management | `/admin/trainers` | `GET/POST /api/v1/trainers/`, `GET/PATCH/DELETE /api/v1/trainers/{id}`, `GET /api/v1/trainers/deleted`, `POST /api/v1/trainers/{id}/restore` |
| Trainer's assigned members | `/trainer`, `/trainer/members` | `GET /api/v1/trainers/me`, `GET /api/v1/trainers/me/members`, `GET /api/v1/trainers/me/members/count` |
| Assign a trainer to a member | Admin member screens | `PATCH /api/v1/trainers/members/{member_id}/assign-trainer` |
| Trainer-managed workout plans and saved versions | `/trainer/workouts`, `/trainer/members`, `/member/workouts` | `GET /api/v1/workouts/me`, `GET/PATCH /api/v1/workouts/members/{member_id}`, `GET /api/v1/workouts/members/{member_id}/history` |
| Member workout completion history | `/member/workouts` | `GET/POST /api/v1/workouts/me/completions` |
| Private member-trainer chat | `/trainer/chat`, `/member/chat` | `GET /api/v1/chat/me`, `POST /api/v1/chat/me/messages`, `GET /api/v1/chat/members/{member_id}`, `POST /api/v1/chat/members/{member_id}/messages` |
| Plans and subscriptions | `/admin/membership`, `/member/membership` | `GET/POST /api/v1/membership/plans`, `PATCH /api/v1/membership/plans/{id}`, `GET /api/v1/membership/subscriptions` and `/subscriptions/me`, `POST /api/v1/membership/subscriptions/me`, `POST /api/v1/membership/subscriptions/{id}/review`, `POST /api/v1/membership/subscriptions/me/{id}/cancel` |
| Member plan/trainer change requests | `/admin/requests`, `/member/membership`, `/member` | `GET/POST /api/v1/member-requests/{membership-change,trainer-change}[/me]`, `POST /api/v1/member-requests/{membership-change,trainer-change}/{id}/review` |
| Member fitness goals and progress | `/member` | `GET /api/v1/progress/me`, `POST /api/v1/progress/me/goals`, `PATCH /api/v1/progress/me/goals/{id}`, `POST /api/v1/progress/me/entries` |
| Active trainer choices | `/member` | `GET /api/v1/trainers/available` |
| People search | Admin screens | `GET /api/v1/search/?q=...` |

Most member, trainer, and search endpoints need a valid access token. The backend also checks the user's role and permission for each action; seeing a page in the frontend does not grant API permission.

Trainers can create or update one current workout plan for each currently assigned member. Each save preserves a full version snapshot, which the assigned trainer can review from the member roster; existing plans are carried into history by the migration. Only that member and their currently assigned trainer can read the current plan. Chat is a private conversation between the same assigned pair; inactive or unassigned accounts cannot send messages.

Members can mark a workout day complete once per day and review the saved completion history. Fitness goals and measurements are private to the member account. Trainer changes and membership plan upgrades/downgrades are requests for gym-admin review; approving a trainer request changes the assignment. Approving a plan change switches the active plan while preserving its expiry date. Renewing the same active plan creates a pending manual-payment request; after approval, its duration is added to the existing expiry.

The member subscription page includes confirmed-payment history and a downloadable demo HTML receipt. It is explicitly labeled as a demo receipt, not a tax invoice or proof of payment. Payment processing remains manual; the admin must confirm payment before a pending purchase or renewal activates.

Member and trainer `DELETE` requests are soft deletes: records are hidden from normal lists and search, but admins can view them in the Deleted tab and restore them. Deactivation is separate: use `PATCH` with `{"is_active": false}` to disable the profile and its linked login; restore does not reactivate an account automatically.

The route folders `app/(auth)` and `app/(dashboard)` are organizational groups in Next.js; the parentheses do not appear in the browser URL.

## What is not connected yet?

- Class schedules and class bookings do not have backend API endpoints. The related dashboard pages show that the feature is not connected.
- Workout logging, progress tracking, and chat notifications/read receipts are not included yet.
- Subscription requests use manual payment confirmation by the gym admin; online payment integration is not enabled.
- Forgot-password currently tells the user to contact the gym administrator; there is no password-reset API yet.

The admin ownership migration assigns existing member and trainer records to the only admin when exactly one admin exists. If a database already has multiple admins, older records without ownership remain unassigned and need an explicit data-owner assignment before those records appear in an admin workspace.

## Common problems

**`No module named 'core'` when starting FastAPI**

Run the FastAPI command from `backend/src`, not from `backend` or the repository root. The app's imports expect `backend/src` to be the working directory.

**Settings or environment-variable errors**

Check that `backend/src/.env` exists, that the required database settings are filled in, and that both token secrets are at least 32 characters long. Start Alembic and FastAPI from `backend/src` so the `.env` file is found.

**Frontend cannot reach the backend**

Make sure the backend is running on port 8000. If it uses another address, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` and restart the frontend. The frontend address must also be listed in `CORS_ORIGINS` in the backend `.env`.

**Database connection or migration errors**

Check the PostgreSQL host, port, username, password, database name, and SSL requirement. Run `alembic upgrade head` from `backend/src` after correcting the settings.

## Useful commands

From `frontend/`:

```powershell
pnpm dev
pnpm build
```

From `backend/src/`:

```powershell
..\venv\Scripts\fastapi.exe dev main.py
..\venv\Scripts\python.exe -m alembic upgrade head
..\venv\Scripts\python.exe create_admin.py
```
