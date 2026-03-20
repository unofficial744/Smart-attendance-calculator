/* ============================================================
   js/auth.js  —  Login · Register · Logout
   ============================================================ */

/* ── Tab switch ───────────────────────────────────────────── */
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('formLogin').style.display    = isLogin ? '' : 'none';
  document.getElementById('formRegister').style.display = isLogin ? 'none' : '';
  document.getElementById('tabLogin').classList.toggle('active',    isLogin);
  document.getElementById('tabRegister').classList.toggle('active', !isLogin);
}

/* ── Register ─────────────────────────────────────────────── */
async function doRegister() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const errEl    = document.getElementById('regErr');
  const btn      = document.getElementById('regBtn');
  errEl.textContent = '';

  if (!name || !email || !password) { errEl.textContent = 'All fields are required.'; return; }
  if (password.length < 6)          { errEl.textContent = 'Password must be at least 6 characters.'; return; }

  btn.disabled = true; btn.textContent = 'Creating account…';
  try {
    const data = await AuthAPI.register(name, email, password);
    persistLogin(data);
    bootApp(data.user);
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    btn.disabled = false; btn.textContent = 'Create account →';
  }
}

/* ── Login ────────────────────────────────────────────────── */
async function doLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginErr');
  const btn      = document.getElementById('loginBtn');
  errEl.textContent = '';

  if (!email || !password) { errEl.textContent = 'Email and password are required.'; return; }

  btn.disabled = true; btn.textContent = 'Logging in…';
  try {
    const data = await AuthAPI.login(email, password);
    persistLogin(data);
    bootApp(data.user);
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    btn.disabled = false; btn.textContent = 'Login →';
  }
}

/* ── Logout ───────────────────────────────────────────────── */
function doLogout() {
  localStorage.removeItem('att_token');
  localStorage.removeItem('att_user');
  // Hide app elements
  document.getElementById('topNav').style.display  = 'none';
  document.getElementById('saveBtn').style.display = 'none';
  closeSavedPanel();
  // Show auth overlay
  document.getElementById('authOverlay').style.display = 'flex';
  showToast('Logged out successfully.');
}

/* ── Helpers ──────────────────────────────────────────────── */
function persistLogin(data) {
  localStorage.setItem('att_token', data.token);
  localStorage.setItem('att_user',  JSON.stringify(data.user));
}

function bootApp(user) {
  document.getElementById('authOverlay').style.display = 'none';
  document.getElementById('topNav').style.display      = 'flex';
  document.getElementById('saveBtn').style.display     = 'inline-flex';
  document.getElementById('navGreeting').textContent   = '👤 ' + user.name;
  loadSessions(); // pre-fetch saved sessions
}

/* ── Auto-login on page load ──────────────────────────────── */
window.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('att_token');
  const user  = JSON.parse(localStorage.getItem('att_user') || 'null');

  if (token && user) {
    try {
      await AuthAPI.me();   // verify token still valid
      bootApp(user);
      document.getElementById('authOverlay').style.display = 'none';
    } catch {
      doLogout();           // token expired → back to login
    }
  }
});
