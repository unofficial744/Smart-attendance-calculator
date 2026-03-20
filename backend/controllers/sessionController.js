/* =============================================================
   controllers/sessionController.js
   Save · Load · Delete calculator data for a logged-in user.
   ============================================================= */

const db = require('../db/database');

/* ── Get All Sessions for User ────────────────────────────── */
function getSessions(req, res) {
  const sessions = db.prepare(
    'SELECT * FROM sessions WHERE user_id = ? ORDER BY saved_at DESC'
  ).all(req.user.id);

  // Enrich each session with calculated stats
  const enriched = sessions.map(s => ({
    ...s,
    stats: computeStats(s.total, s.attended, s.target_pct),
  }));

  res.json({ success: true, sessions: enriched });
}

/* ── Save / Update a Session ──────────────────────────────── */
function saveSession(req, res) {
  const { label, total, attended, target_pct } = req.body;

  if (total === undefined || attended === undefined) {
    return res.status(400).json({ success: false, message: 'total and attended are required.' });
  }
  if (Number(attended) > Number(total)) {
    return res.status(400).json({ success: false, message: 'Attended cannot exceed total classes.' });
  }
  if (![75, 80, 90].includes(Number(target_pct))) {
    return res.status(400).json({ success: false, message: 'target_pct must be 75, 80, or 90.' });
  }

  const result = db.prepare(
    `INSERT INTO sessions (user_id, label, total, attended, target_pct)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    req.user.id,
    label?.trim() || 'My Session',
    Number(total),
    Number(attended),
    Number(target_pct)
  );

  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({
    success: true,
    message: 'Session saved!',
    session: { ...session, stats: computeStats(session.total, session.attended, session.target_pct) },
  });
}

/* ── Update a Session ─────────────────────────────────────── */
function updateSession(req, res) {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

  const label      = req.body.label      !== undefined ? req.body.label.trim()          : session.label;
  const total      = req.body.total      !== undefined ? Number(req.body.total)          : session.total;
  const attended   = req.body.attended   !== undefined ? Number(req.body.attended)       : session.attended;
  const target_pct = req.body.target_pct !== undefined ? Number(req.body.target_pct)    : session.target_pct;

  if (attended > total) {
    return res.status(400).json({ success: false, message: 'Attended cannot exceed total classes.' });
  }

  db.prepare(
    'UPDATE sessions SET label=?, total=?, attended=?, target_pct=?, saved_at=datetime("now") WHERE id=?'
  ).run(label, total, attended, target_pct, session.id);

  const updated = db.prepare('SELECT * FROM sessions WHERE id = ?').get(session.id);
  res.json({
    success: true,
    message: 'Session updated!',
    session: { ...updated, stats: computeStats(updated.total, updated.attended, updated.target_pct) },
  });
}

/* ── Delete a Session ─────────────────────────────────────── */
function deleteSession(req, res) {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

  db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
  res.json({ success: true, message: `"${session.label}" deleted.` });
}

/* ── Internal: compute attendance stats ───────────────────── */
function computeStats(total, attended, target_pct) {
  const missed  = total - attended;
  const pct     = total > 0 ? parseFloat(((attended / total) * 100).toFixed(2)) : 0;
  const t       = target_pct / 100;

  const classesNeeded = pct < target_pct && total > 0
    ? Math.max(0, Math.ceil((t * total - attended) / (1 - t)))
    : 0;
  const canSkip = pct >= target_pct
    ? Math.max(0, Math.floor(attended / t - total))
    : 0;

  let status = 'safe';
  if (pct < 60)           status = 'danger';
  else if (pct < target_pct) status = 'warning';

  return { total, attended, missed, percentage: pct, status, classesNeeded, canSkip };
}

module.exports = { getSessions, saveSession, updateSession, deleteSession };
