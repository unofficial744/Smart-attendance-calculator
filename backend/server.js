/* =============================================================
   server.js  —  Express Application Entry Point
   ============================================================= */

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

// Boot database (creates tables if needed)
require('./db/database');

const app = express();

/* ── CORS ─────────────────────────────────────────────────── */
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5500',        // VS Code Live Server
    'http://127.0.0.1:5500',
    'http://localhost:5000',
    'null',                          // file:// opened directly in browser
  ],
  credentials: true,
}));

/* ── Body parsers ─────────────────────────────────────────── */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ── Dev logger ───────────────────────────────────────────── */
app.use((req, _res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}]  ${req.method}  ${req.url}`);
  next();
});

/* ── API Routes ───────────────────────────────────────────── */
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/sessions', require('./routes/sessions'));

/* ── Health check ─────────────────────────────────────────── */
app.get('/api/health', (_req, res) =>
  res.json({ success: true, message: 'Smart Attendance API is running 🚀' })
);

/* ── Serve frontend (production) ──────────────────────────── */
const frontendPath = path.join(__dirname, '..', 'frontend');
if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
  app.get('*', (_req, res) => res.sendFile(path.join(frontendPath, 'index.html')));
}

/* ── 404 ──────────────────────────────────────────────────── */
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));

/* ── Global error handler ─────────────────────────────────── */
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

/* ── Start ────────────────────────────────────────────────── */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀  Server  →  http://localhost:${PORT}`);
  console.log(`🔑  Auth    →  http://localhost:${PORT}/api/auth`);
  console.log(`💾  Data    →  http://localhost:${PORT}/api/sessions\n`);
});
