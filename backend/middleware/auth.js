/* =============================================================
   middleware/auth.js  —  Protect routes with JWT
   ============================================================= */

const jwt = require('jsonwebtoken');
require('dotenv').config();

function protect(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
  }

  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    req.user = decoded; // { id, name, email }
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Token invalid or expired. Please log in again.' });
  }
}

module.exports = { protect };
