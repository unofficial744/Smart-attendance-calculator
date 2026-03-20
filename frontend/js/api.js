/* ============================================================
   js/api.js  —  Centralised HTTP client
   All fetch() calls go through here. Token auto-attached.
   ============================================================ */

const API = 'http://localhost:5001/api';

async function http(endpoint, opts = {}) {
  const token = localStorage.getItem('att_token');
  const res   = await fetch(API + endpoint, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

const AuthAPI = {
  register : (name, email, password) => http('/auth/register', { method:'POST', body: JSON.stringify({ name, email, password }) }),
  login    : (email, password)       => http('/auth/login',    { method:'POST', body: JSON.stringify({ email, password }) }),
  me       : ()                      => http('/auth/me'),
};

const SessionsAPI = {
  getAll : ()                           => http('/sessions'),
  save   : (label, total, attended, target_pct) =>
             http('/sessions', { method:'POST', body: JSON.stringify({ label, total, attended, target_pct }) }),
  update : (id, payload)               => http('/sessions/' + id, { method:'PUT',    body: JSON.stringify(payload) }),
  remove : (id)                        => http('/sessions/' + id, { method:'DELETE' }),
};
