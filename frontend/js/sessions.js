/* ============================================================
   js/sessions.js  —  Save · Load · Delete calculator sessions
   Wires into the existing calculator inputs / outputs.
   ============================================================ */

/* ── Open / Close Drawer ──────────────────────────────────── */
function openSavedPanel() {
  loadSessions();
  document.getElementById('sessionsDrawer').classList.add('open');
  document.getElementById('drawerOverlay').classList.add('open');
}

function closeSavedPanel() {
  document.getElementById('sessionsDrawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
}

/* ── Load All Sessions from Backend ───────────────────────── */
async function loadSessions() {
  const listEl = document.getElementById('sessionList');
  listEl.innerHTML = '<p class="empty-msg">Loading…</p>';
  try {
    const data = await SessionsAPI.getAll();
    renderSessionList(data.sessions);
  } catch {
    listEl.innerHTML = '<p class="empty-msg">Could not load sessions.</p>';
  }
}

/* ── Render Session Cards ─────────────────────────────────── */
function renderSessionList(sessions) {
  const listEl = document.getElementById('sessionList');
  if (!sessions.length) {
    listEl.innerHTML = '<p class="empty-msg">No saved sessions yet.<br/>Fill the calculator and hit <strong>Save Session</strong>.</p>';
    return;
  }

  listEl.innerHTML = sessions.map(s => {
    const { percentage, status } = s.stats;
    const pct  = percentage.toFixed(1);
    const barW = Math.min(100, percentage);
    const date = new Date(s.saved_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
    return `
      <div class="session-item" onclick="loadSession(${s.id})" id="si-${s.id}">
        <button class="session-del" onclick="event.stopPropagation();removeSession(${s.id},'${s.label.replace(/'/g,"\\'")}')">✕</button>
        <div class="session-item-top">
          <span class="session-label">${s.label}</span>
          <span class="session-pct ${status}">${pct}%</span>
        </div>
        <div class="session-bar-wrap">
          <div class="session-bar ${status}" style="width:${barW}%"></div>
        </div>
        <div class="session-meta">
          <span>${s.attended}/${s.total} classes</span>
          <span>Target ${s.target_pct}%</span>
          <span>${date}</span>
        </div>
      </div>
    `;
  }).join('');
}

/* ── Save Current Calculator State ───────────────────────── */
async function saveSession() {
  const total    = parseFloat(document.getElementById('totalInput').value)    || 0;
  const attended = parseFloat(document.getElementById('attendedInput').value) || 0;
  const target   = parseFloat(document.getElementById('targetInput').value)   || 80;

  if (!total) { showToast('Enter Total Classes before saving.'); return; }

  // Ask for a label
  const label = prompt('Give this session a name (e.g. "Sem 3 — Physics"):', 'My Session');
  if (label === null) return; // user cancelled

  const btn = document.getElementById('saveBtn');
  btn.disabled = true;
  try {
    await SessionsAPI.save(label.trim() || 'My Session', total, attended, target);
    showToast('✓ Session saved!');
    loadSessions(); // refresh drawer list in background
  } catch (err) {
    showToast('Save failed: ' + err.message);
  } finally {
    btn.disabled = false;
  }
}

/* ── Load a Session into the Calculator ───────────────────── */
async function loadSession(id) {
  try {
    const data    = await SessionsAPI.getAll();
    const session = data.sessions.find(s => s.id === id);
    if (!session) return;

    document.getElementById('totalInput').value    = session.total;
    document.getElementById('attendedInput').value = session.attended;
    document.getElementById('targetInput').value   = session.target_pct;

    calculate();          // trigger full recalc + chart refresh
    closeSavedPanel();
    showToast('✓ "' + session.label + '" loaded!');
  } catch (err) {
    showToast('Could not load session: ' + err.message);
  }
}

/* ── Delete a Session ─────────────────────────────────────── */
async function removeSession(id, label) {
  if (!confirm(`Delete "${label}"?`)) return;
  try {
    await SessionsAPI.remove(id);
    showToast('"' + label + '" deleted.');
    loadSessions();
  } catch (err) {
    showToast('Delete failed: ' + err.message);
  }
}
