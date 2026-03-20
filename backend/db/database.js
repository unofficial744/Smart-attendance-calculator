/* =============================================================
   db/database.js  —  SQLite setup via better-sqlite3
   Creates tables automatically on first run.
   ============================================================= */

const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');
require('dotenv').config();

const DB_PATH = process.env.DB_PATH || './db/attendance.db';
const dir     = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(path.resolve(DB_PATH));

// Performance & integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  /* ── Users ─────────────────────────────────── */
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    password   TEXT    NOT NULL,
    created_at TEXT    DEFAULT (datetime('now'))
  );

  /* ── Saved Calculator Sessions ──────────────── */
  /* One row per save — user can save/load sessions */
  CREATE TABLE IF NOT EXISTS sessions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL,
    label        TEXT    NOT NULL DEFAULT 'My Session',
    total        INTEGER NOT NULL DEFAULT 0,
    attended     INTEGER NOT NULL DEFAULT 0,
    target_pct   INTEGER NOT NULL DEFAULT 80,
    saved_at     TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

console.log('✅  Database ready at', path.resolve(DB_PATH));
module.exports = db;
