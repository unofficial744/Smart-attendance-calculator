# Smart Attendance Calculator — Full Stack

Your original Smart Attendance Calculator + a complete Node.js backend.
Students can **register**, **login**, **save** their calculator state to the cloud,
and **reload** any saved session anytime.

---

## 📁 File Structure

```
smart-attendance-fullstack/
│
├── backend/                         ← Node.js + Express API
│   ├── server.js                    ← App entry point
│   ├── package.json                 ← Dependencies
│   ├── .env                         ← Config (PORT, JWT_SECRET, DB_PATH)
│   │
│   ├── db/
│   │   └── database.js              ← SQLite schema (users + sessions)
│   │
│   ├── middleware/
│   │   └── auth.js                  ← JWT protect middleware
│   │
│   ├── controllers/
│   │   ├── authController.js        ← register, login, getMe
│   │   └── sessionController.js     ← save, load, update, delete sessions
│   │
│   └── routes/
│       ├── auth.js                  ← POST /register /login  GET /me
│       └── sessions.js              ← GET POST PUT DELETE /sessions
│
└── frontend/                        ← Your original calculator + auth UI
    ├── index.html                   ← Updated with login screen + navbar
    │
    ├── css/
    │   ├── variables.css            ← (original)
    │   ├── base.css                 ← (original)
    │   ├── layout.css               ← (original)
    │   ├── components.css           ← (original)
    │   ├── charts.css               ← (original)
    │   └── auth.css                 ← NEW — auth overlay, navbar, drawer
    │
    └── js/
        ├── calculator.js            ← (original — untouched)
        ├── charts.js                ← (original — untouched)
        ├── app.js                   ← Updated — showToast + patchCalculate
        ├── api.js                   ← NEW — AuthAPI + SessionsAPI
        ├── auth.js                  ← NEW — login, register, logout
        └── sessions.js              ← NEW — save, load, delete sessions
```

---

## 🚀 Setup — 3 Steps

### Step 1 — Install backend dependencies
```bash
cd smart-attendance-fullstack/backend
npm install
```

### Step 2 — Start the backend server
```bash
# Development (auto-restart on save)
npm run dev

# OR production
npm start
```
Server starts at → **http://localhost:5000**

### Step 3 — Open the frontend
Open `frontend/index.html` in your browser.

> **Tip:** Use **VS Code Live Server** (right-click → Open with Live Server) for best experience.
> It runs on port 5500 which is already whitelisted in the backend CORS config.

---

## ✨ New Features Added

| Feature | How it works |
|---------|-------------|
| **Register** | Create account with name, email, password (bcrypt hashed) |
| **Login / Logout** | JWT token stored in localStorage, auto-login on page reload |
| **Save Session** | Click "Save Session" → enter a label → saved to SQLite database |
| **Load Session** | Open "Saved" drawer → click any session → calculator fills automatically |
| **Delete Session** | Hover a saved session → click ✕ to delete |
| **All original features** | Calculator, charts, prediction, copy — all untouched and working |

---

## 🔗 API Endpoints

### Auth
| Method | URL | Body | Description |
|--------|-----|------|-------------|
| POST | `/api/auth/register` | `{ name, email, password }` | Create account |
| POST | `/api/auth/login` | `{ email, password }` | Login, receive JWT |
| GET | `/api/auth/me` | — | Get current user (protected) |

### Sessions
> All session routes require `Authorization: Bearer <token>` header

| Method | URL | Body | Description |
|--------|-----|------|-------------|
| GET | `/api/sessions` | — | Get all saved sessions for user |
| POST | `/api/sessions` | `{ label, total, attended, target_pct }` | Save new session |
| PUT | `/api/sessions/:id` | `{ label?, total?, attended?, target_pct? }` | Update session |
| DELETE | `/api/sessions/:id` | — | Delete session |

---

## 🗃️ Database Schema (SQLite)

```sql
-- Users table
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  password   TEXT NOT NULL,        -- bcrypt hashed (12 rounds)
  created_at TEXT DEFAULT (datetime('now'))
);

-- Saved calculator sessions
CREATE TABLE sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL DEFAULT 'My Session',
  total      INTEGER NOT NULL DEFAULT 0,
  attended   INTEGER NOT NULL DEFAULT 0,
  target_pct INTEGER NOT NULL DEFAULT 80,   -- 75 | 80 | 90
  saved_at   TEXT DEFAULT (datetime('now'))
);
```

---

## ⚙️ Environment Variables (`backend/.env`)

```env
PORT=5000
JWT_SECRET=change_this_to_a_long_random_string_in_production
JWT_EXPIRES_IN=7d
DB_PATH=./db/attendance.db
```

> ⚠️ **Important:** Change `JWT_SECRET` before deploying to production.

---

## 🔐 Security

- Passwords hashed with **bcryptjs** (12 rounds)
- Auth via **JWT** tokens (7-day expiry by default)
- All session routes verify **token + ownership** before any DB operation
- SQLite **foreign key cascades** — deleting a user removes all their sessions
