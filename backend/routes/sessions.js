/* routes/sessions.js */
const router = require('express').Router();
const { getSessions, saveSession, updateSession, deleteSession } = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');

router.use(protect);                          // all routes protected

router.get('/',       getSessions);           // GET    /api/sessions
router.post('/',      saveSession);           // POST   /api/sessions
router.put('/:id',    updateSession);         // PUT    /api/sessions/:id
router.delete('/:id', deleteSession);         // DELETE /api/sessions/:id

module.exports = router;
